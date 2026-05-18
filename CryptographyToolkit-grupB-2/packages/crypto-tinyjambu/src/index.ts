export type TinyJambuVariant = 'tinyjambu128v2' | 'tinyjambu192v2' | 'tinyjambu256v2';

export const TINYJAMBU_AEAD_NONCE_BYTES = 12;
export const TINYJAMBU_AEAD_TAG_BYTES = 8;

/** @deprecated Use getTinyJambuKeyBytes('tinyjambu128v2') */
export const TINYJAMBU128_AEAD_KEY_BYTES = 16;
/** @deprecated Use TINYJAMBU_AEAD_NONCE_BYTES */
export const TINYJAMBU128_AEAD_NONCE_BYTES = TINYJAMBU_AEAD_NONCE_BYTES;
/** @deprecated Use TINYJAMBU_AEAD_TAG_BYTES */
export const TINYJAMBU128_AEAD_TAG_BYTES = TINYJAMBU_AEAD_TAG_BYTES;

export function getTinyJambuKeyBytes(variant: TinyJambuVariant): number {
  switch (variant) {
    case 'tinyjambu128v2':
      return 16;
    case 'tinyjambu192v2':
      return 24;
    case 'tinyjambu256v2':
      return 32;
    default: {
      const _x: never = variant;
      throw new Error(`Unsupported TinyJAMBU variant: ${_x}`);
    }
  }
}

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

export interface TinyJambuEngine {
  aeadEncrypt(input: AeadEncryptInput): Promise<AeadEncryptOutput>;
}

export interface EngineLoadResult {
  engine: TinyJambuEngine;
  mode: 'wasm' | 'stub';
  reason?: string;
}

export class TinyJambuEngineStub implements TinyJambuEngine {
  private readonly variant: TinyJambuVariant;

  constructor(variant: TinyJambuVariant) {
    this.variant = variant;
  }

  async aeadEncrypt(input: AeadEncryptInput): Promise<AeadEncryptOutput> {
    const keyBytes = getTinyJambuKeyBytes(this.variant);
    validateLengths(input.key, keyBytes, 'key');
    validateLengths(input.nonce, TINYJAMBU_AEAD_NONCE_BYTES, 'nonce');

    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      toBufferSource(input.key),
      { name: 'HKDF' },
      false,
      ['deriveBits'],
    );

    const bits = await crypto.subtle.deriveBits(
      {
        name: 'HKDF',
        hash: 'SHA-256',
        salt: toBufferSource(input.nonce),
        info: toBufferSource(input.associatedData),
      },
      keyMaterial,
      input.plaintext.length * 8,
    );

    const keystream = new Uint8Array(bits);
    const ciphertext = xorBytes(input.plaintext, keystream);
    const tagFull = await hashConcat(input.associatedData, ciphertext);
    const tag = tagFull.slice(0, TINYJAMBU_AEAD_TAG_BYTES);

    return { ciphertext, tag };
  }
}

export class TinyJambuEngineWasm implements TinyJambuEngine {
  private readonly module: EmscriptenModule;
  private readonly variant: TinyJambuVariant;
  private readonly exportName: string;

  private constructor(module: EmscriptenModule, variant: TinyJambuVariant, exportName: string) {
    this.module = module;
    this.variant = variant;
    this.exportName = exportName;
  }

  static async create(variant: TinyJambuVariant): Promise<TinyJambuEngineWasm> {
    const config = getVariantWasmConfig(variant);
    const createModule = await loadWasmFactory(config.moduleName);
    const wasmBaseUrl = `${window.location.origin}/`;
    const module = await createModule({
      locateFile: (path: string) => `${wasmBaseUrl}${path}`,
    });
    assertModuleShape(module);
    return new TinyJambuEngineWasm(module, variant, config.exportName);
  }

  async aeadEncrypt(input: AeadEncryptInput): Promise<AeadEncryptOutput> {
    const keyBytes = getTinyJambuKeyBytes(this.variant);
    validateLengths(input.key, keyBytes, 'key');
    validateLengths(input.nonce, TINYJAMBU_AEAD_NONCE_BYTES, 'nonce');

    const msgLen = input.plaintext.length;
    if (!this.module.HEAPU8) {
      throw new Error('WASM memory is unavailable');
    }
    const ctPtr = this.module._malloc(msgLen);
    const tagPtr = this.module._malloc(TINYJAMBU_AEAD_TAG_BYTES);
    const msgPtr = this.module._malloc(msgLen);
    const adPtr = this.module._malloc(input.associatedData.length);
    const noncePtr = this.module._malloc(input.nonce.length);
    const keyPtr = this.module._malloc(input.key.length);

    try {
      this.module.HEAPU8.set(input.plaintext, msgPtr);
      this.module.HEAPU8.set(input.associatedData, adPtr);
      this.module.HEAPU8.set(input.nonce, noncePtr);
      this.module.HEAPU8.set(input.key, keyPtr);

      const encryptFn = this.module.cwrap(this.exportName, 'number', [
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
        throw new Error(`${this.exportName} failed with code ${rc}`);
      }

      const ciphertext = new Uint8Array(this.module.HEAPU8.subarray(ctPtr, ctPtr + msgLen));
      const tag = new Uint8Array(
        this.module.HEAPU8.subarray(tagPtr, tagPtr + TINYJAMBU_AEAD_TAG_BYTES),
      );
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

export async function createTinyJambuEngine(variant: TinyJambuVariant): Promise<EngineLoadResult> {
  try {
    const engine = await TinyJambuEngineWasm.create(variant);
    return { engine, mode: 'wasm' };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { engine: new TinyJambuEngineStub(variant), mode: 'stub', reason };
  }
}

/** @deprecated Use createTinyJambuEngine('tinyjambu128v2') */
export async function createTinyJambu128Engine(): Promise<EngineLoadResult> {
  return createTinyJambuEngine('tinyjambu128v2');
}

function getVariantWasmConfig(variant: TinyJambuVariant): { moduleName: string; exportName: string } {
  switch (variant) {
    case 'tinyjambu128v2':
      return { moduleName: 'tinyjambu128_wasm', exportName: 'tinyjambu128_aead_encrypt' };
    case 'tinyjambu192v2':
      return { moduleName: 'tinyjambu192_wasm', exportName: 'tinyjambu192_aead_encrypt' };
    case 'tinyjambu256v2':
      return { moduleName: 'tinyjambu256_wasm', exportName: 'tinyjambu256_aead_encrypt' };
    default: {
      const _x: never = variant;
      throw new Error(`Unsupported TinyJAMBU variant: ${_x}`);
    }
  }
}

function validateLengths(value: Uint8Array, size: number, label: string): void {
  if (value.length !== size) {
    throw new Error(`${label} must be exactly ${size} bytes`);
  }
}

function xorBytes(left: Uint8Array, right: Uint8Array): Uint8Array {
  if (left.length !== right.length) {
    throw new Error('xor input lengths differ');
  }
  return left.map((value, index) => value ^ right[index]);
}

async function hashConcat(a: Uint8Array, b: Uint8Array): Promise<Uint8Array> {
  const merged = new Uint8Array(a.length + b.length);
  merged.set(a, 0);
  merged.set(b, a.length);
  const digest = await crypto.subtle.digest('SHA-256', toBufferSource(merged));
  return new Uint8Array(digest);
}

function toBufferSource(value: Uint8Array): ArrayBuffer {
  return new Uint8Array(value).buffer;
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
