/** 80-bit key and 80-bit IV (IV is passed as `nonce` in the internal AEAD-shaped API). */
export const TRIVIUM_KEY_BYTES = 10;
export const TRIVIUM_NONCE_BYTES = 10;

export interface AeadEncryptInput {
  plaintext: Uint8Array;
  associatedData: Uint8Array;
  key: Uint8Array;
  nonce: Uint8Array;
}

export interface AeadEncryptOutput {
  ciphertext: Uint8Array;
  tag: Uint8Array;
}

export interface TriviumEngine {
  aeadEncrypt(input: AeadEncryptInput): Promise<AeadEncryptOutput>;
}

export interface EngineLoadResult {
  engine: TriviumEngine;
  mode: 'wasm' | 'stub';
  reason?: string;
}

export class TriviumEngineStub implements TriviumEngine {
  async aeadEncrypt(input: AeadEncryptInput): Promise<AeadEncryptOutput> {
    validateLengths(input.key, TRIVIUM_KEY_BYTES, 'key');
    validateLengths(input.nonce, TRIVIUM_NONCE_BYTES, 'nonce');

    const s = new Uint8Array(288);
    
    for (let i = 0; i < 10; i++) {
      for (let j = 0; j < 8; j++) {
        s[i * 8 + j] = (input.key[9 - i] >> (7 - j)) & 1;
        s[93 + i * 8 + j] = (input.nonce[9 - i] >> (7 - j)) & 1;
      }
    }
    
    s[285] = 1; s[286] = 1; s[287] = 1;
    
    for (let step = 0; step < 1152; step++) {
      const t1 = s[65] ^ s[92];
      const t2 = s[161] ^ s[176];
      const t3 = s[242] ^ s[287];
      
      const updated_t1 = t1 ^ (s[90] & s[91]) ^ s[170];
      const updated_t2 = t2 ^ (s[174] & s[175]) ^ s[263];
      const updated_t3 = t3 ^ (s[285] & s[286]) ^ s[68];
      
      for (let i = 287; i > 177; i--) s[i] = s[i - 1];
      s[177] = updated_t2;
      for (let i = 176; i > 93; i--) s[i] = s[i - 1];
      s[93] = updated_t1;
      for (let i = 92; i > 0; i--) s[i] = s[i - 1];
      s[0] = updated_t3;
    }
    
    const ciphertext = new Uint8Array(input.plaintext.length);
    for (let byte_idx = 0; byte_idx < input.plaintext.length; byte_idx++) {
      let ks_byte = 0;
      for (let bit = 0; bit < 8; bit++) {
        const t1 = s[65] ^ s[92];
        const t2 = s[161] ^ s[176];
        const t3 = s[242] ^ s[287];
        
        const z = t1 ^ t2 ^ t3;
        ks_byte |= (z << bit);
        
        const updated_t1 = t1 ^ (s[90] & s[91]) ^ s[170];
        const updated_t2 = t2 ^ (s[174] & s[175]) ^ s[263];
        const updated_t3 = t3 ^ (s[285] & s[286]) ^ s[68];
        
        for (let i = 287; i > 177; i--) s[i] = s[i - 1];
        s[177] = updated_t2;
        for (let i = 176; i > 93; i--) s[i] = s[i - 1];
        s[93] = updated_t1;
        for (let i = 92; i > 0; i--) s[i] = s[i - 1];
        s[0] = updated_t3;
      }
      ciphertext[byte_idx] = input.plaintext[byte_idx] ^ ks_byte;
    }
    
    return { ciphertext, tag: new Uint8Array(0) };
  }
}

export class TriviumEngineWasm implements TriviumEngine {
  private readonly module: EmscriptenModule;

  private constructor(module: EmscriptenModule) {
    this.module = module;
  }

  static async create(): Promise<TriviumEngineWasm> {
    const createModule = await loadWasmFactory('trivium_wasm');
    const wasmBaseUrl = `${window.location.origin}/`;
    const module = await createModule({
      locateFile: (path: string) => `${wasmBaseUrl}${path}`,
    });
    assertModuleShape(module);
    return new TriviumEngineWasm(module);
  }

  async aeadEncrypt(input: AeadEncryptInput): Promise<AeadEncryptOutput> {
    validateLengths(input.key, TRIVIUM_KEY_BYTES, 'key');
    validateLengths(input.nonce, TRIVIUM_NONCE_BYTES, 'nonce');

    const msgLen = input.plaintext.length;
    if (!this.module.HEAPU8) {
      throw new Error('WASM memory is unavailable');
    }
    const ctPtr = this.module._malloc(msgLen);
    const tagPtr = this.module._malloc(1);
    const msgPtr = this.module._malloc(msgLen);
    const adPtr = this.module._malloc(input.associatedData.length);
    const noncePtr = this.module._malloc(input.nonce.length);
    const keyPtr = this.module._malloc(input.key.length);

    try {
      if (msgLen > 0) this.module.HEAPU8.set(input.plaintext, msgPtr);
      if (input.associatedData.length > 0) this.module.HEAPU8.set(input.associatedData, adPtr);
      this.module.HEAPU8.set(input.nonce, noncePtr);
      this.module.HEAPU8.set(input.key, keyPtr);

      const encryptFn = this.module.cwrap('trivium_encrypt', 'number', [
        'number',
        'number',
        'number',
        'bigint',
        'number',
        'bigint',
        'number',
        'number',
      ]);

      const rc = encryptFn(
        ctPtr,
        tagPtr,
        msgPtr,
        BigInt(msgLen),
        adPtr,
        BigInt(input.associatedData.length),
        noncePtr,
        keyPtr,
      );

      if (rc !== 0) {
        throw new Error(`trivium_encrypt failed with code ${rc}`);
      }

      const ciphertext = msgLen > 0 ? new Uint8Array(this.module.HEAPU8.subarray(ctPtr, ctPtr + msgLen)) : new Uint8Array(0);
      const tag = new Uint8Array(0); // No tag for Trivium
      return { ciphertext, tag };
    } finally {
      this.module._free(ctPtr);
      this.module._free(tagPtr);
      this.module._free(msgPtr);
      this.module._free(adPtr);
      this.module._free(noncePtr);
      this.module._free(keyPtr);
    }
  }
}

export async function createTriviumEngine(): Promise<EngineLoadResult> {
  try {
    const engine = await TriviumEngineWasm.create();
    return { engine, mode: 'wasm' };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { engine: new TriviumEngineStub(), mode: 'stub', reason };
  }
}

function validateLengths(value: Uint8Array, size: number, label: string): void {
  if (value.length !== size) {
    throw new Error(`${label} must be exactly ${size} bytes`);
  }
}

type CreateModuleFactory = (opts: {
  locateFile: (path: string) => string;
}) => Promise<unknown>;

interface EmscriptenModule {
  cwrap: (
    name: string,
    returnType: string,
    argTypes: string[],
  ) => (...args: Array<number | bigint>) => number;
  _malloc: (size: number) => number;
  _free: (ptr: number) => void;
  HEAPU8: Uint8Array;
}

function assertModuleShape(module: unknown): asserts module is EmscriptenModule {
  const maybe = module as Partial<EmscriptenModule> | null | undefined;
  if (
    !maybe ||
    typeof maybe.cwrap !== 'function' ||
    typeof maybe._malloc !== 'function' ||
    typeof maybe._free !== 'function' ||
    !(maybe.HEAPU8 instanceof Uint8Array)
  ) {
    throw new Error('Invalid WASM module shape');
  }
}

async function loadWasmFactory(moduleName: string): Promise<CreateModuleFactory> {
  const modulePath = `${window.location.origin}/${moduleName}.js`;
  const factoryModule = await import(/* @vite-ignore */ modulePath);
  return factoryModule.default as CreateModuleFactory;
}
