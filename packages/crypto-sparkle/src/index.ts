export type SchwaemmVariant =
  | 'schwaemm128128v2'
  | 'schwaemm192192v2'
  | 'schwaemm256128v2'
  | 'schwaemm256256v2';

export function getSchwaemmKeyBytes(variant: SchwaemmVariant): number {
  switch (variant) {
    case 'schwaemm128128v2':
      return 16;
    case 'schwaemm192192v2':
      return 24;
    case 'schwaemm256128v2':
      return 16;
    case 'schwaemm256256v2':
      return 32;
    default: {
      const _x: never = variant;
      throw new Error(`Unsupported SCHWAEMM variant: ${_x}`);
    }
  }
}

export function getSchwaemmNonceBytes(variant: SchwaemmVariant): number {
  switch (variant) {
    case 'schwaemm128128v2':
      return 16;
    case 'schwaemm192192v2':
      return 24;
    case 'schwaemm256128v2':
      return 32;
    case 'schwaemm256256v2':
      return 32;
    default: {
      const _x: never = variant;
      throw new Error(`Unsupported SCHWAEMM variant: ${_x}`);
    }
  }
}

export function getSchwaemmTagBytes(variant: SchwaemmVariant): number {
  switch (variant) {
    case 'schwaemm128128v2':
    case 'schwaemm256128v2':
      return 16;
    case 'schwaemm192192v2':
      return 24;
    case 'schwaemm256256v2':
      return 32;
    default: {
      const _x: never = variant;
      throw new Error(`Unsupported SCHWAEMM variant: ${_x}`);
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

export interface SchwaemmEngine {
  aeadEncrypt(input: AeadEncryptInput): Promise<AeadEncryptOutput>;
}

export interface EngineLoadResult {
  engine: SchwaemmEngine;
  mode: 'wasm' | 'stub';
  reason?: string;
}

export class SchwaemmEngineStub implements SchwaemmEngine {
  private readonly variant: SchwaemmVariant;

  constructor(variant: SchwaemmVariant) {
    this.variant = variant;
  }

  async aeadEncrypt(input: AeadEncryptInput): Promise<AeadEncryptOutput> {
    const keyBytes = getSchwaemmKeyBytes(this.variant);
    const nonceBytes = getSchwaemmNonceBytes(this.variant);
    const tagBytes = getSchwaemmTagBytes(this.variant);

    validateLengths(input.key, keyBytes, 'key');
    validateLengths(input.nonce, nonceBytes, 'nonce');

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
    const tag = tagFull.slice(0, tagBytes);

    return { ciphertext, tag };
  }
}

export class SchwaemmEngineWasm implements SchwaemmEngine {
  private readonly module: EmscriptenModule;
  private readonly exportName: string;
  private readonly variant: SchwaemmVariant;

  private constructor(module: EmscriptenModule, variant: SchwaemmVariant, exportName: string) {
    this.module = module;
    this.variant = variant;
    this.exportName = exportName;
  }

  static async create(variant: SchwaemmVariant): Promise<SchwaemmEngineWasm> {
    const config = getVariantWasmConfig(variant);
    const createModule = await loadWasmFactory(config.moduleName);
    const wasmBaseUrl = `${window.location.origin}/`;
    const module = await createModule({
      locateFile: (path: string) => `${wasmBaseUrl}${path}`,
    });
    assertModuleShape(module);
    return new SchwaemmEngineWasm(module, variant, config.exportName);
  }

  async aeadEncrypt(input: AeadEncryptInput): Promise<AeadEncryptOutput> {
    const keyBytes = getSchwaemmKeyBytes(this.variant);
    const nonceBytes = getSchwaemmNonceBytes(this.variant);
    const tagBytes = getSchwaemmTagBytes(this.variant);

    validateLengths(input.key, keyBytes, 'key');
    validateLengths(input.nonce, nonceBytes, 'nonce');

    const msgLen = input.plaintext.length;
    if (!this.module.HEAPU8) {
      throw new Error('WASM memory is unavailable');
    }
    const ctPtr = this.module._malloc(msgLen);
    const tagPtr = this.module._malloc(tagBytes);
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
      const tag = new Uint8Array(this.module.HEAPU8.subarray(tagPtr, tagPtr + tagBytes));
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

export async function createSchwaemmEngine(variant: SchwaemmVariant): Promise<EngineLoadResult> {
  try {
    const engine = await SchwaemmEngineWasm.create(variant);
    return { engine, mode: 'wasm' };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { engine: new SchwaemmEngineStub(variant), mode: 'stub', reason };
  }
}

function getVariantWasmConfig(variant: SchwaemmVariant): { moduleName: string; exportName: string } {
  switch (variant) {
    case 'schwaemm128128v2':
      return { moduleName: 'schwaemm128128_wasm', exportName: 'schwaemm128128_aead_encrypt' };
    case 'schwaemm192192v2':
      return { moduleName: 'schwaemm192192_wasm', exportName: 'schwaemm192192_aead_encrypt' };
    case 'schwaemm256128v2':
      return { moduleName: 'schwaemm256128_wasm', exportName: 'schwaemm256128_aead_encrypt' };
    case 'schwaemm256256v2':
      return { moduleName: 'schwaemm256256_wasm', exportName: 'schwaemm256256_aead_encrypt' };
    default: {
      const _x: never = variant;
      throw new Error(`Unsupported SCHWAEMM variant: ${_x}`);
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

/** ESCH-256 v2 digest size (Sparkle hash submission). */
export const ESCH256_DIGEST_BYTES = 32;
/** ESCH-384 v2 digest size. */
export const ESCH384_DIGEST_BYTES = 48;

function runCryptoHashWasm(
  module: EmscriptenModule,
  exportName: string,
  outLen: number,
  data: Uint8Array,
): Uint8Array {
  const outPtr = module._malloc(outLen);
  const inPtr = module._malloc(data.length);
  try {
    module.HEAPU8.set(data, inPtr);
    const hashFn = module.cwrap(exportName, 'number', ['number', 'number', 'bigint']);
    const rc = hashFn(outPtr, inPtr, BigInt(data.length));
    if (rc !== 0) {
      throw new Error(`${exportName} failed with code ${rc}`);
    }
    return new Uint8Array(module.HEAPU8.subarray(outPtr, outPtr + outLen));
  } finally {
    module._free(outPtr);
    module._free(inPtr);
  }
}

async function loadHashModule(moduleName: string): Promise<EmscriptenModule> {
  const createModule = await loadWasmFactory(moduleName);
  const wasmBaseUrl = `${window.location.origin}/`;
  const module = await createModule({
    locateFile: (path: string) => `${wasmBaseUrl}${path}`,
  });
  assertModuleShape(module);
  return module;
}

/** ESCH-256 (v2) hash of message bytes. WASM when available, else SHA-256 placeholder. */
export async function esch256Hash(data: Uint8Array): Promise<Uint8Array> {
  try {
    const module = await loadHashModule('esch256_hash_wasm');
    return runCryptoHashWasm(module, 'esch256_crypto_hash', ESCH256_DIGEST_BYTES, data);
  } catch {
    const digest = await crypto.subtle.digest('SHA-256', toBufferSource(data));
    return new Uint8Array(digest);
  }
}

/** ESCH-384 (v2) hash of message bytes. WASM when available, else SHA-384 placeholder. */
export async function esch384Hash(data: Uint8Array): Promise<Uint8Array> {
  try {
    const module = await loadHashModule('esch384_hash_wasm');
    return runCryptoHashWasm(module, 'esch384_crypto_hash', ESCH384_DIGEST_BYTES, data);
  } catch {
    const digest = await crypto.subtle.digest('SHA-384', toBufferSource(data));
    return new Uint8Array(digest);
  }
}
