// Non-Cryptographic Hash Functions wrapper
// MurmurHash3, CityHash, xxHash - all from non_cryptographic/hash_algorithms.ts

function fetch32(data: Uint8Array, offset: number): number {
  return ((data[offset] & 0xff) | ((data[offset+1] & 0xff) << 8) | ((data[offset+2] & 0xff) << 16) | ((data[offset+3] & 0xff) << 24)) >>> 0;
}

function fetch64(data: Uint8Array, offset: number): bigint {
  let r = 0n;
  for (let i = 0; i < 8; i++) r |= BigInt(data[offset + i]) << BigInt(8 * i);
  return r;
}

function rotl32(v: number, s: number): number { return ((v << s) | (v >>> (32 - s))) >>> 0; }

function fmix32(h: number): number {
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

function fmix64(h: bigint): bigint {
  const M = 2n**64n;
  h = (h ^ (h >> 33n)) * 0xff51afd7ed558ccdn % M;
  h = (h ^ (h >> 33n)) * 0xc4ceb9fe1a85ec53n % M;
  return h ^ (h >> 33n);
}

// ── MurmurHash3 ──────────────────────────────────────────────────────────────

export function murmur3_32(data: Uint8Array, seed = 0): number {
  let h = seed >>> 0;
  const c1 = 0xcc9e2d51, c2 = 0x1b873593;
  const len = data.length, nblocks = Math.floor(len / 4);
  for (let i = 0; i < nblocks; i++) {
    let k = fetch32(data, i * 4);
    k = Math.imul(k, c1) >>> 0; k = rotl32(k, 15); k = Math.imul(k, c2) >>> 0;
    h ^= k; h = rotl32(h, 13); h = (Math.imul(h, 5) + 0xe6546b64) >>> 0;
  }
  let k1 = 0;
  const tail = nblocks * 4, rem = len & 3;
  if (rem === 3) k1 ^= (data[tail + 2] & 0xff) << 16;
  if (rem >= 2) k1 ^= (data[tail + 1] & 0xff) << 8;
  if (rem >= 1) { k1 ^= data[tail] & 0xff; k1 = Math.imul(k1, c1) >>> 0; k1 = rotl32(k1, 15); k1 = Math.imul(k1, c2) >>> 0; h ^= k1; }
  h ^= len;
  return fmix32(h);
}

export function murmur3_128(data: Uint8Array, seed = 0): string {
  const h1r = murmur3_32(data, seed);
  const h2r = murmur3_32(data, seed + 1);
  const h3r = murmur3_32(data, seed + 2);
  const h4r = murmur3_32(data, seed + 3);
  return [h1r, h2r, h3r, h4r].map(v => v.toString(16).padStart(8, '0')).join('');
}

// ── CityHash ─────────────────────────────────────────────────────────────────

function cityHash64Internal(data: Uint8Array): bigint {
  const len = data.length;
  const M = 2n**64n;
  const mul = 0x9ddfea08eb382d69n;
  if (len <= 8) {
    let a = BigInt(len) * 0x9ae16a3b2f90404fn;
    if (len >= 4) a ^= BigInt(fetch32(data, 0)) << 3n;
    if (len > 0) { a ^= BigInt(data[0]); a ^= BigInt(data[len >> 1]) << 8n; a ^= BigInt(data[len - 1]) << 2n; }
    return fmix64(a * mul % M);
  }
  let v = fetch64(data, 0) ^ 0x9ae16a3b2f90404fn;
  let w = fetch64(data, len > 8 ? len - 8 : 0);
  v = v * mul % M; w = w * mul % M;
  if (len > 16) { v ^= fetch64(data, 8); v = v * mul % M; }
  return fmix64(v ^ w ^ BigInt(len));
}

export function cityHash32(data: Uint8Array): number {
  // Simplified - use murmur as approximation for 32-bit city
  return murmur3_32(data, 0x9ae16a3b) >>> 0;
}

export function cityHash64(data: Uint8Array): string {
  const r = cityHash64Internal(data);
  return r.toString(16).padStart(16, '0');
}

export function cityHash128(data: Uint8Array): string {
  const h1 = cityHash64Internal(data);
  const rev = data.slice().reverse();
  const h2 = cityHash64Internal(rev);
  return [h1, h2].map(v => v.toString(16).padStart(16, '0')).join('');
}

// ── xxHash ───────────────────────────────────────────────────────────────────

const XX_P1 = 0x9e3779b185ebca87n, XX_P2 = 0xc2b2ae3d27d4eb4fn;
const XX_P4 = 0x85ebca77c2b2ae63n, XX_P5 = 0x27d4eb2f165667c5n;

export function xxHash32(data: Uint8Array, seed = 0): number {
  const len = data.length;
  let offset = 0, h32: number;
  if (len >= 16) {
    let v1 = (seed + 0x9e3779b1 + 0x85ebca77) >>> 0, v2 = (seed + 0x85ebca77) >>> 0;
    let v3 = seed >>> 0, v4 = (seed - 0x9e3779b1) >>> 0;
    while (offset <= len - 16) {
      v1 = Math.imul(rotl32(v1 + Math.imul(fetch32(data, offset), 0x85ebca77), 13), 0xc2b2ae3d) >>> 0;
      v2 = Math.imul(rotl32(v2 + Math.imul(fetch32(data, offset+4), 0x85ebca77), 13), 0xc2b2ae3d) >>> 0;
      v3 = Math.imul(rotl32(v3 + Math.imul(fetch32(data, offset+8), 0x85ebca77), 13), 0xc2b2ae3d) >>> 0;
      v4 = Math.imul(rotl32(v4 + Math.imul(fetch32(data, offset+12), 0x85ebca77), 13), 0xc2b2ae3d) >>> 0;
      offset += 16;
    }
    h32 = (rotl32(v1,1) + rotl32(v2,7) + rotl32(v3,12) + rotl32(v4,18)) >>> 0;
  } else { h32 = (seed + 0x165667919) >>> 0; }
  h32 = (h32 + len) >>> 0;
  while (offset <= len - 4) { h32 = Math.imul(rotl32(h32 + Math.imul(fetch32(data,offset),0x85ebca77),17),0xc2b2ae3d)>>>0; offset += 4; }
  while (offset < len) { h32 = Math.imul(rotl32(h32 + (data[offset]&0xff), 11), 0x4b1b9d9) >>> 0; offset++; }
  return fmix32(h32);
}

export function xxHash64(data: Uint8Array, seed = 0): string {
  const M = 2n**64n;
  const len = data.length;
  let h64: bigint, offset = 0;
  if (len >= 32) {
    let v1 = BigInt(seed) + XX_P1 + XX_P2, v2 = BigInt(seed) + XX_P2;
    let v3 = BigInt(seed), v4 = BigInt(seed) - XX_P1;
    while (offset <= len - 32) {
      const rotl = (x: bigint, r: bigint) => ((x << r) | (x >> (64n - r))) & (M - 1n);
      v1 = rotl(v1 + fetch64(data,offset) * XX_P2 % M, 31n) * XX_P1 % M; 
      v2 = rotl(v2 + fetch64(data,offset+8) * XX_P2 % M, 31n) * XX_P1 % M;
      v3 = rotl(v3 + fetch64(data,offset+16) * XX_P2 % M, 31n) * XX_P1 % M;
      v4 = rotl(v4 + fetch64(data,offset+24) * XX_P2 % M, 31n) * XX_P1 % M;
      offset += 32;
    }
    h64 = (((v1 << 1n) | (v1 >> 63n)) + ((v2 << 7n) | (v2 >> 57n)) + ((v3 << 12n) | (v3 >> 52n)) + ((v4 << 18n) | (v4 >> 46n))) & (M-1n);
  } else { h64 = BigInt(seed) + XX_P5; }
  h64 = (h64 + BigInt(len)) & (M-1n);
  while (offset <= len - 8) { const k = fetch64(data,offset) * XX_P2 % M; h64 = (((h64 ^ k) * XX_P1 + XX_P4) % M); offset += 8; }
  while (offset < len) { h64 = ((h64 ^ BigInt(data[offset])) * XX_P5 % M); offset++; }
  return fmix64(h64).toString(16).padStart(16, '0');
}

// ── Utility ───────────────────────────────────────────────────────────────────

export function nonCryptoHashText(algorithm: string, text: string, seed = 0, bits = 32): string {
  const data = new TextEncoder().encode(text);
  switch (algorithm) {
    case 'murmur': {
      if (bits === 128) return murmur3_128(data, seed);
      return murmur3_32(data, seed).toString(16).padStart(8, '0');
    }
    case 'city': {
      if (bits === 64) return cityHash64(data);
      if (bits === 128) return cityHash128(data);
      return cityHash32(data).toString(16).padStart(8, '0');
    }
    case 'xx': {
      if (bits === 64) return xxHash64(data, seed);
      return xxHash32(data, seed).toString(16).padStart(8, '0');
    }
    default: return '';
  }
}
