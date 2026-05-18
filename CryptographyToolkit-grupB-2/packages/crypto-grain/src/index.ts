/**
 * Grain — eSTREAM v1 stream cipher (80-bit key, 64-bit IV), software reference
 * (ref_grain.c; based on public Grain v1 implementation).
 */

export const GRAINS_V1_KEY_BYTES = 10;
export const GRAINS_V1_IV_BYTES = 8;

export interface StreamXorInput {
  plaintext: Uint8Array;
  key: Uint8Array;
  iv: Uint8Array;
}

export interface GrainStreamEngine {
  streamXor(input: StreamXorInput): Promise<Uint8Array>;
}

export interface EngineLoadResult {
  engine: GrainStreamEngine;
  mode: 'wasm' | 'stub';
  reason?: string;
}

export class GrainStreamEngineStub implements GrainStreamEngine {
  async streamXor(input: StreamXorInput): Promise<Uint8Array> {
    validateLengths(input.key, GRAINS_V1_KEY_BYTES, 'key');
    validateLengths(input.iv, GRAINS_V1_IV_BYTES, 'iv');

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
        salt: toBufferSource(input.iv),
        info: new TextEncoder().encode('grain-v1-stub'),
      },
      keyMaterial,
      input.plaintext.length * 8,
    );

    const ks = new Uint8Array(bits);
    return xorBytes(input.plaintext, ks);
  }
}

export class GrainStreamEngineWasm implements GrainStreamEngine {
  private readonly module: EmscriptenModule;

  private constructor(module: EmscriptenModule) {
    this.module = module;
  }

  static async create(): Promise<GrainStreamEngineWasm> {
    const createModule = await loadWasmFactory('grain_stream_wasm');
    const wasmBaseUrl = `${window.location.origin}/`;
    const module = await createModule({
      locateFile: (path: string) => `${wasmBaseUrl}${path}`,
    });
    assertModuleShape(module);
    return new GrainStreamEngineWasm(module);
  }

  async streamXor(input: StreamXorInput): Promise<Uint8Array> {
    validateLengths(input.key, GRAINS_V1_KEY_BYTES, 'key');
    validateLengths(input.iv, GRAINS_V1_IV_BYTES, 'iv');

    const len = input.plaintext.length;
    if (!this.module.HEAPU8) {
      throw new Error('WASM memory is unavailable');
    }

    const outPtr = this.module._malloc(len);
    const keyPtr = this.module._malloc(GRAINS_V1_KEY_BYTES);
    const ivPtr = this.module._malloc(GRAINS_V1_IV_BYTES);
    const msgPtr = this.module._malloc(len);

    try {
      this.module.HEAPU8.set(input.key, keyPtr);
      this.module.HEAPU8.set(input.iv, ivPtr);
      this.module.HEAPU8.set(input.plaintext, msgPtr);

      const fn = this.module.cwrap('grain_stream_xor', 'number', [
        'number',
        'number',
        'number',
        'number',
        'number',
      ]);
      const rc = fn(outPtr, keyPtr, ivPtr, msgPtr, len);
      if (rc !== 0) {
        throw new Error(`grain_stream_xor failed with code ${rc}`);
      }
      return new Uint8Array(this.module.HEAPU8.subarray(outPtr, outPtr + len));
    } finally {
      this.module._free(outPtr);
      this.module._free(keyPtr);
      this.module._free(ivPtr);
      this.module._free(msgPtr);
    }
  }
}

export async function createGrainStreamEngine(): Promise<EngineLoadResult> {
  try {
    const engine = await GrainStreamEngineWasm.create();
    return { engine, mode: 'wasm' };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { engine: new GrainStreamEngineStub(), mode: 'stub', reason };
  }
}

function validateLengths(value: Uint8Array, size: number, label: string): void {
  if (value.length !== size) {
    throw new Error(`${label} must be exactly ${size} bytes`);
  }
}

function xorBytes(a: Uint8Array, b: Uint8Array): Uint8Array {
  if (a.length !== b.length) {
    throw new Error('xor input lengths differ');
  }
  return a.map((v, i) => v ^ b[i]!);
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
  ) => (...args: number[]) => number;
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
