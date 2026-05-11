// A5/1 Stream Cipher — TypeScript adaptation
// Original JavaScript source: PasanAbeysekara/A5-1-Cipher-Visualizer
// https://github.com/PasanAbeysekara/A5-1-Cipher-Visualizer
// Adapted for TypeScript with typed interfaces and module exports.

export const A51_KEY_BYTES = 8; // 64-bit key

const LFSR_X_CONFIG = { length: 19, taps: [18, 17, 16, 13], clockBitIndex: 8,  outputBitIndex: 18 };
const LFSR_Y_CONFIG = { length: 22, taps: [21, 20],          clockBitIndex: 10, outputBitIndex: 21 };
const LFSR_Z_CONFIG = { length: 23, taps: [22, 21, 20, 7],   clockBitIndex: 10, outputBitIndex: 22 };

interface LfsrConfig {
  length: number;
  taps: number[];
  clockBitIndex: number;
  outputBitIndex: number;
}

function clockLFSR(lfsrArray: number[], config: LfsrConfig, externalInputBit: number | null = null): number {
  let feedbackBit = 0;
  config.taps.forEach((tapIndex) => {
    feedbackBit ^= lfsrArray[tapIndex];
  });
  if (externalInputBit !== null) {
    feedbackBit ^= externalInputBit;
  }
  for (let i = config.length - 1; i > 0; i--) {
    lfsrArray[i] = lfsrArray[i - 1];
  }
  lfsrArray[0] = feedbackBit;
  return lfsrArray[config.outputBitIndex];
}

function initializeRegisters(
  lfsrX: number[],
  lfsrY: number[],
  lfsrZ: number[],
  keyBits: number[],
  frameBits: number[],
): void {
  // Stage 1: zero all registers
  lfsrX.fill(0);
  lfsrY.fill(0);
  lfsrZ.fill(0);

  // Stage 2: mix in 64-bit key
  for (let i = 0; i < 64; i++) {
    clockLFSR(lfsrX, LFSR_X_CONFIG, keyBits[i]);
    clockLFSR(lfsrY, LFSR_Y_CONFIG, keyBits[i]);
    clockLFSR(lfsrZ, LFSR_Z_CONFIG, keyBits[i]);
  }

  // Stage 3: mix in 22-bit frame number
  for (let i = 0; i < 22; i++) {
    clockLFSR(lfsrX, LFSR_X_CONFIG, frameBits[i]);
    clockLFSR(lfsrY, LFSR_Y_CONFIG, frameBits[i]);
    clockLFSR(lfsrZ, LFSR_Z_CONFIG, frameBits[i]);
  }

  // Stage 4: 100 dummy clocks with majority rule, output discarded
  for (let i = 0; i < 100; i++) {
    const clockBitX = lfsrX[LFSR_X_CONFIG.clockBitIndex];
    const clockBitY = lfsrY[LFSR_Y_CONFIG.clockBitIndex];
    const clockBitZ = lfsrZ[LFSR_Z_CONFIG.clockBitIndex];
    const majority = (clockBitX + clockBitY + clockBitZ >= 2) ? 1 : 0;
    if (clockBitX === majority) { clockLFSR(lfsrX, LFSR_X_CONFIG); }
    if (clockBitY === majority) { clockLFSR(lfsrY, LFSR_Y_CONFIG); }
    if (clockBitZ === majority) { clockLFSR(lfsrZ, LFSR_Z_CONFIG); }
  }
}

function bytesToBits(bytes: Uint8Array, count: number): number[] {
  const bits: number[] = [];
  for (let i = 0; i < count; i++) {
    bits.push((bytes[i >>> 3] >>> (i & 7)) & 1);
  }
  return bits;
}

export interface A51EncryptInput {
  plaintext: Uint8Array;
  key: Uint8Array;     // exactly 8 bytes (64 bits)
  frameNumber: number; // 0 – 4194303 (22 bits)
}

export interface A51EncryptOutput {
  ciphertext: Uint8Array;
  keystream: Uint8Array;
}

export function a51Encrypt(input: A51EncryptInput): A51EncryptOutput {
  if (input.key.length !== A51_KEY_BYTES) {
    throw new Error(`A5/1 key must be exactly ${A51_KEY_BYTES} bytes (64 bits)`);
  }

  // Convert key bytes to 64 individual bits
  const keyBits = bytesToBits(input.key, 64);

  // Convert frame number to 22 individual bits (LSB first)
  const fn = input.frameNumber & 0x3FFFFF;
  const frameBits: number[] = [];
  for (let i = 0; i < 22; i++) {
    frameBits.push((fn >>> i) & 1);
  }

  // Allocate and initialize the three LFSRs
  const lfsrX = new Array<number>(LFSR_X_CONFIG.length).fill(0);
  const lfsrY = new Array<number>(LFSR_Y_CONFIG.length).fill(0);
  const lfsrZ = new Array<number>(LFSR_Z_CONFIG.length).fill(0);

  initializeRegisters(lfsrX, lfsrY, lfsrZ, keyBits, frameBits);

  // Generate keystream and encrypt
  const byteCount = input.plaintext.length;
  const keystream = new Uint8Array(byteCount);
  const ciphertext = new Uint8Array(byteCount);

  for (let b = 0; b < byteCount; b++) {
    let keystreamByte = 0;
    for (let j = 0; j < 8; j++) {
      const clockBitX = lfsrX[LFSR_X_CONFIG.clockBitIndex];
      const clockBitY = lfsrY[LFSR_Y_CONFIG.clockBitIndex];
      const clockBitZ = lfsrZ[LFSR_Z_CONFIG.clockBitIndex];
      const majority = (clockBitX + clockBitY + clockBitZ >= 2) ? 1 : 0;

      const outputX = (clockBitX === majority) ? clockLFSR(lfsrX, LFSR_X_CONFIG) : lfsrX[LFSR_X_CONFIG.outputBitIndex];
      const outputY = (clockBitY === majority) ? clockLFSR(lfsrY, LFSR_Y_CONFIG) : lfsrY[LFSR_Y_CONFIG.outputBitIndex];
      const outputZ = (clockBitZ === majority) ? clockLFSR(lfsrZ, LFSR_Z_CONFIG) : lfsrZ[LFSR_Z_CONFIG.outputBitIndex];

      const keystreamBit = outputX ^ outputY ^ outputZ;
      keystreamByte |= keystreamBit << j;
    }
    keystream[b] = keystreamByte;
    ciphertext[b] = input.plaintext[b] ^ keystreamByte;
  }

  return { ciphertext, keystream };
}
