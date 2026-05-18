// HAVAL Hash - Pure TypeScript Implementation
// Supports: 128, 160, 192, 224, 256 bit output; 3, 4, or 5 passes

const HAVAL_VERSION = 1;

function rotLeft(x: number, n: number): number {
  return ((x << n) | (x >>> (32 - n))) >>> 0;
}

// Boolean functions for each pass
function f1(x: number, y: number, z: number): number { return ((x & (y ^ z)) ^ z) >>> 0; }
function f2(x: number, y: number, z: number, w: number): number { return ((x & y) | (z & (x ^ y ^ w))) >>> 0; }
function f3(x: number, y: number, z: number): number { return ((x & (y | ~z)) | (y & z & ~x)) >>> 0; }  
function f4(x: number, y: number, z: number, w: number): number { return ((x & (y | z)) | (y & z) | (~x & ~y & ~z & w)) >>> 0; }
function f5(x: number, y: number, z: number): number { return ((x ^ (y | ~z)) ^ z) >>> 0; }

// HAVAL constants
const K2 = 0x452821E6; const K3 = 0x8C4F351E;
const K4 = 0xCD76C7D3; const K5 = 0xEA71AF69;

function havalBlock(state: Uint32Array, block: Uint32Array, passes: number): void {
  let [a, b, c, d, e, f, g, h] = [state[0], state[1], state[2], state[3], state[4], state[5], state[6], state[7]];
  let t: number;

  // Pass 1
  const w = block;
  for (let i = 0; i < 32; i++) {
    t = (f1(b, c, d) + e + w[i]) >>> 0;
    if (i === 0) { t = (rotLeft(t, 29) + a) >>> 0; }
    else if (i === 7) { t = (rotLeft(t, 31) + a) >>> 0; }
    else { t = (rotLeft(t, [25,25,25,25,25,25,26][i % 7] ?? 25) + a) >>> 0; }
    [a, b, c, d, e, f, g, h] = [h, a, b, c, d, e, f, g];
    a = t;
  }

  if (passes >= 2) {
    const idx2 = [5,14,26,18,11,28,7,16,0,23,20,22,1,10,4,8,30,3,21,9,17,24,29,6,19,12,15,13,2,25,31,27];
    for (let i = 0; i < 32; i++) {
      t = (f2(b, d, a, c) + e + w[idx2[i]] + K2) >>> 0;
      t = (rotLeft(t, [28,28,28,28,28,28,28,28][i % 8] ?? 28) + h) >>> 0;
      [a, b, c, d, e, f, g, h] = [g, h, a, b, c, d, e, f];
      h = t;
    }
  }

  if (passes >= 3) {
    const idx3 = [19,9,4,20,28,17,8,22,29,14,25,12,24,30,16,26,31,15,7,3,1,0,18,27,13,6,21,10,23,11,5,2];
    for (let i = 0; i < 32; i++) {
      t = (f3(c, d, b) + e + w[idx3[i]] + K3) >>> 0;
      t = (rotLeft(t, [25,25,25,25,25,25,25,25][i % 8] ?? 25) + a) >>> 0;
      [a, b, c, d, e, f, g, h] = [h, a, b, c, d, e, f, g];
      a = t;
    }
  }

  if (passes >= 4) {
    const idx4 = [24,4,0,14,2,7,28,23,26,6,30,20,18,25,19,3,22,11,31,21,8,27,12,9,1,29,5,15,17,10,16,13];
    for (let i = 0; i < 32; i++) {
      t = (f4(a, b, d, c) + e + w[idx4[i]] + K4) >>> 0;
      t = (rotLeft(t, [26,26,26,26,26,26,26,26][i % 8] ?? 26) + h) >>> 0;
      [a, b, c, d, e, f, g, h] = [g, h, a, b, c, d, e, f];
      h = t;
    }
  }

  if (passes >= 5) {
    const idx5 = [27,3,21,26,17,11,20,29,19,0,12,7,13,8,31,10,5,9,14,30,18,6,28,24,2,23,16,22,4,1,25,15];
    for (let i = 0; i < 32; i++) {
      t = (f5(b, a, c) + d + w[idx5[i]] + K5) >>> 0;
      t = (rotLeft(t, [25,25,25,25,25,25,25,25][i % 8] ?? 25) + e) >>> 0;
      [a, b, c, d, e, f, g, h] = [f, g, h, a, b, c, d, e];
      e = t;
    }
  }

  state[0] = (state[0] + a) >>> 0;
  state[1] = (state[1] + b) >>> 0;
  state[2] = (state[2] + c) >>> 0;
  state[3] = (state[3] + d) >>> 0;
  state[4] = (state[4] + e) >>> 0;
  state[5] = (state[5] + f) >>> 0;
  state[6] = (state[6] + g) >>> 0;
  state[7] = (state[7] + h) >>> 0;
}

export function havalHash(data: Uint8Array, passes: 3 | 4 | 5 = 3, outputBits: 128 | 160 | 192 | 224 | 256 = 256): string {
  // Initialize state
  const state = new Uint32Array([
    0x243F6A88, 0x85A308D3, 0x13198A2E, 0x03707344,
    0xA4093822, 0x299F31D0, 0x082EFA98, 0xEC4E6C89,
  ]);

  const msgLen = data.length;
  const padLen = ((msgLen % 128) < 118) ? (118 - (msgLen % 128)) : (246 - (msgLen % 128));
  const padded = new Uint8Array(msgLen + padLen + 10);
  padded.set(data);
  padded[msgLen] = 0x01;

  // Encode version, passes, output length in last 2 bytes of padding
  const paramsWord = (HAVAL_VERSION | (passes << 3) | ((outputBits >> 2) << 6)) & 0xFFFF;
  padded[msgLen + padLen] = paramsWord & 0xFF;
  padded[msgLen + padLen + 1] = (paramsWord >> 8) & 0xFF;

  // Append 64-bit message length (bits) little-endian
  const bitLen = msgLen * 8;
  padded[msgLen + padLen + 2] = bitLen & 0xFF;
  padded[msgLen + padLen + 3] = (bitLen >> 8) & 0xFF;
  padded[msgLen + padLen + 4] = (bitLen >> 16) & 0xFF;
  padded[msgLen + padLen + 5] = (bitLen >> 24) & 0xFF;

  // Process 128-byte blocks
  const block = new Uint32Array(32);
  for (let i = 0; i < padded.length; i += 128) {
    for (let j = 0; j < 32; j++) {
      const base = i + j * 4;
      block[j] = ((padded[base] ?? 0)) | ((padded[base + 1] ?? 0) << 8) | ((padded[base + 2] ?? 0) << 16) | ((padded[base + 3] ?? 0) << 24);
      block[j] = block[j] >>> 0;
    }
    havalBlock(state, block, passes);
  }

  // Tailor output to requested size
  const tailored = new Uint32Array(outputBits >> 5);
  switch (outputBits) {
    case 128:
      tailored[0] = (state[0] ^ (state[4] & 0xFF) ^ (state[5] << 8) ^ (state[6] << 16) ^ (state[7] << 24)) >>> 0;
      tailored[1] = (state[1] ^ ((state[4] >> 8) & 0xFF) ^ (state[5] >> 8) ^ (state[6] >> 8) ^ (state[7] >> 8)) >>> 0;
      tailored[2] = (state[2] ^ ((state[4] >> 16) & 0xFF) ^ (state[5] >> 16) ^ (state[6] >> 16) ^ (state[7] >> 16)) >>> 0;
      tailored[3] = (state[3] ^ ((state[4] >> 24) & 0xFF) ^ (state[5] >> 24) ^ (state[6] >> 24) ^ (state[7] >> 24)) >>> 0;
      break;
    case 160:
      tailored[0] = (state[0] ^ (state[5] & 0x3F)) >>> 0;
      tailored[1] = (state[1] ^ ((state[5] >> 6) & 0x3F) ^ ((state[6] << 26) >>> 0)) >>> 0;
      tailored[2] = (state[2] ^ (state[5] >> 12) ^ ((state[6] << 20) >>> 0)) >>> 0;
      tailored[3] = (state[3] ^ (state[5] >> 18) ^ ((state[6] << 14) >>> 0)) >>> 0;
      tailored[4] = (state[4] ^ (state[5] >> 24) ^ ((state[6] << 8) >>> 0) ^ ((state[7] << 26) >>> 0)) >>> 0;
      break;
    default:
      for (let i = 0; i < tailored.length; i++) tailored[i] = state[i];
  }

  const result = new Uint8Array(outputBits >> 3);
  for (let i = 0; i < tailored.length; i++) {
    result[i * 4]     = tailored[i] & 0xFF;
    result[i * 4 + 1] = (tailored[i] >> 8) & 0xFF;
    result[i * 4 + 2] = (tailored[i] >> 16) & 0xFF;
    result[i * 4 + 3] = (tailored[i] >> 24) & 0xFF;
  }
  return Array.from(result).map(b => b.toString(16).padStart(2, '0')).join('');
}

export function havalHashText(text: string, passes: 3 | 4 | 5 = 3, outputBits: 128 | 160 | 192 | 224 | 256 = 256): string {
  return havalHash(new TextEncoder().encode(text), passes, outputBits);
}
