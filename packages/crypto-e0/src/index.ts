// E0 Bluetooth stream cipher (Bluetooth Core Spec v4.1)
// Key:   16 bytes  (Kc - 128-bit session key)
// Nonce: 10 bytes  (6 bytes BD_ADDR + 4 bytes master clock CLK)
// Output: ciphertext only (stream cipher, no authentication tag)

import { e0EncryptPure } from './e0-pure';

export const E0_KEY_BYTES = 16;
export const E0_ADDR_BYTES = 6;
export const E0_CLOCK_BYTES = 4;
export const E0_NONCE_BYTES = E0_ADDR_BYTES + E0_CLOCK_BYTES;

export interface StreamEncryptInput {
  plaintext: Uint8Array;
  key: Uint8Array;
  nonce: Uint8Array;
}

export interface StreamEncryptOutput {
  ciphertext: Uint8Array;
}

export interface E0Engine {
  streamEncrypt(input: StreamEncryptInput): Promise<StreamEncryptOutput>;
}

export interface EngineLoadResult {
  engine: E0Engine;
  mode: 'pure-ts';
}

export class E0EnginePure implements E0Engine {
  async streamEncrypt(input: StreamEncryptInput): Promise<StreamEncryptOutput> {
    validateLength(input.key, E0_KEY_BYTES, 'key');
    validateLength(input.nonce, E0_NONCE_BYTES, 'nonce (BD_ADDR + CLK)');
    const ciphertext = e0EncryptPure(input.plaintext, input.key, input.nonce);
    return { ciphertext };
  }
}

export async function createE0Engine(): Promise<EngineLoadResult> {
  return { engine: new E0EnginePure(), mode: 'pure-ts' };
}

function validateLength(value: Uint8Array, size: number, label: string): void {
  if (value.length !== size) {
    throw new Error(`${label} must be exactly ${size} bytes`);
  }
}
