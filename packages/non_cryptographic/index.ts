// Hash Algorithms Implementation
// MurmurHash, CityHash, xxHash with seed support
// Derived from non_cryptographic/hash_algorithms.ts

// Helper functions
function uint32ToBytes(value: number): Uint8Array {
  const bytes = new Uint8Array(4);
  bytes[0] = value & 0xff;
  bytes[1] = (value >> 8) & 0xff;
  bytes[2] = (value >> 16) & 0xff;
  bytes[3] = (value >> 24) & 0xff;
  return bytes;
}

function uint64ToBytes(value: bigint): Uint8Array {
  const bytes = new Uint8Array(8);
  for (let i = 0; i < 8; i++) {
    bytes[i] = Number((value >> BigInt(8 * i)) & 0xFFn);
  }
  return bytes;
}

function fetch32(data: Uint8Array, offset: number): number {
  return (
    (data[offset] & 0xff) |
    ((data[offset + 1] & 0xff) << 8) |
    ((data[offset + 2] & 0xff) << 16) |
    ((data[offset + 3] & 0xff) << 24)
  ) >>> 0;
}

function fetch64(data: Uint8Array, offset: number): bigint {
  let result = 0n;
  for (let i = 0; i < 8; i++) {
    result |= BigInt(data[offset + i]) << BigInt(8 * i);
  }
  return result;
}

function rotl32(value: number, shift: number): number {
  return ((value << shift) | (value >>> (32 - shift))) >>> 0;
}

function fmix32(h: number): number {
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h;
}

function fmix64(h: bigint): bigint {
  h = (h ^ (h >> 33n)) * 0xff51afd7ed558ccdn % (2n ** 64n);
  h = (h ^ (h >> 33n)) * 0xc4ceb9fe1a85ec53n % (2n ** 64n);
  return h ^ (h >> 33n);
}

function hashLen16(u: number, v: number, mul: number): number {
  let a = Math.imul((u ^ v) >>> 0, mul) >>> 0;
  a ^= a >>> 16;
  a = Math.imul(a, mul) >>> 0;
  a ^= a >>> 13;
  a = Math.imul(a, mul) >>> 0;
  return a;
}

function hashLen0to24(data: Uint8Array): number {
  const len = data.length;
  if (len <= 4) {
    let a = 0;
    for (let i = 0; i < len; i++) {
      a = (a << 8) | (data[i] & 0xff);
    }
    return fmix32((a * 0x9ae16a3b) ^ (len * 0xc3a5c85c));
  }
  if (len <= 12) {
    return hashLen16(
      (fetch32(data, 0) >>> 0) + (fetch32(data, len - 4) >>> 0),
      (fetch32(data, (len >> 1) & 4) >>> 0) + len,
      0x9ae16a3b,
    );
  }
  return hashLen16(
    fetch32(data, 0) + (fetch32(data, len - 4) >>> 0),
    fetch32(data, len - 8) + len,
    0xc3a5c85c,
  );
}

function hashLen0to16_64(data: Uint8Array): bigint {
  const len = data.length;
  if (len >= 8) {
    const mul = 0x9ddfea08eb382d69n;
    const a = fetch64(data, 0) * 0xc2b2ae3d27d4eb4fn % (2n ** 64n);
    const b = fetch64(data, len - 8);
    const c = (b * mul % (2n ** 64n)) << 32n;
    const d = (a + b) * mul % (2n ** 64n);
    return (d + c) % (2n ** 64n);
  }
  if (len >= 4) {
    const mul = 0x9ddfea08eb382d69n;
    const a = BigInt(fetch32(data, 0));
    const b = BigInt(fetch32(data, len - 4));
    return ((a + b * 0x9ddfea08eb382d69n) * mul % (2n ** 64n)) << 32n;
  }
  if (len > 0) {
    const a = BigInt(data[0]);
    const b = BigInt(data[len >> 1]);
    const c = BigInt(data[len - 1]);
    const y = a + (b << 8n);
    const z = BigInt(len) + (c << 2n);
    return (y * 0x9ddfea08eb382d69n % (2n ** 64n)) ^ z;
  }
  return 0x9ae16a3b2f90404fn;
}

// ──────────── MurmurHash ────────────
export function murmurHash32(data: Uint8Array, seed = 0): Uint8Array {
  let h = seed >>> 0;
  const c1 = 0xcc9e2d51;
  const c2 = 0x1b873593;
  const len = data.length;
  const nblocks = Math.floor(len / 4);

  for (let i = 0; i < nblocks; i++) {
    let k = fetch32(data, i * 4);
    k = Math.imul(k, c1) >>> 0;
    k = rotl32(k, 15);
    k = Math.imul(k, c2) >>> 0;
    h ^= k;
    h = rotl32(h, 13);
    h = (Math.imul(h, 5) + 0xe6546b64) >>> 0;
  }

  let k1 = 0;
  const tailOffset = nblocks * 4;
  const tailSize = len & 3;
  if (tailSize === 3) k1 ^= (data[tailOffset + 2] & 0xff) << 16;
  if (tailSize >= 2) k1 ^= (data[tailOffset + 1] & 0xff) << 8;
  if (tailSize >= 1) {
    k1 ^= data[tailOffset] & 0xff;
    k1 = Math.imul(k1, c1) >>> 0;
    k1 = rotl32(k1, 15);
    k1 = Math.imul(k1, c2) >>> 0;
    h ^= k1;
  }
  h ^= len;
  return uint32ToBytes(fmix32(h));
}

export function murmurHash64(data: Uint8Array, seed = 0): Uint8Array {
  let h = BigInt(seed);
  const len = data.length;
  const nblocks = Math.floor(len / 8);

  for (let i = 0; i < nblocks; i++) {
    let k = fetch64(data, i * 8);
    k = k * 0xc6a4a7935bd1e995n % (2n ** 64n);
    k = (k << 47n) | (k >> 17n);
    k = k * 0xc6a4a7935bd1e995n % (2n ** 64n);
    h ^= k;
    h = (h << 47n) | (h >> 17n);
    h = h * 0xc6a4a7935bd1e995n % (2n ** 64n);
  }

  let k1 = 0n;
  const tailOffset = nblocks * 8;
  const tailSize = len & 7;
  if (tailSize >= 7) k1 ^= BigInt(data[tailOffset + 6]) << 48n;
  if (tailSize >= 6) k1 ^= BigInt(data[tailOffset + 5]) << 40n;
  if (tailSize >= 5) k1 ^= BigInt(data[tailOffset + 4]) << 32n;
  if (tailSize >= 4) k1 ^= BigInt(data[tailOffset + 3]) << 24n;
  if (tailSize >= 3) k1 ^= BigInt(data[tailOffset + 2]) << 16n;
  if (tailSize >= 2) k1 ^= BigInt(data[tailOffset + 1]) << 8n;
  if (tailSize >= 1) k1 ^= BigInt(data[tailOffset]);

  k1 = k1 * 0xc6a4a7935bd1e995n % (2n ** 64n);
  k1 = (k1 << 47n) | (k1 >> 17n);
  k1 = k1 * 0xc6a4a7935bd1e995n % (2n ** 64n);
  h ^= k1;
  h ^= BigInt(len);
  return uint64ToBytes(fmix64(h));
}

export function murmurHash128(data: Uint8Array, seed = 0): Uint8Array {
  const h1 = BigInt('0x' + Array.from(murmurHash64(data, seed)).map(b => b.toString(16).padStart(2,'0')).join(''));
  const h2 = BigInt('0x' + Array.from(murmurHash64(data, seed + 1)).map(b => b.toString(16).padStart(2,'0')).join(''));
  const result = new Uint8Array(16);
  result.set(uint64ToBytes(h1), 0);
  result.set(uint64ToBytes(h2), 8);
  return result;
}

// ──────────── CityHash ────────────
export function cityHash32(data: Uint8Array): Uint8Array {
  const len = data.length;
  if (len <= 24) {
    return uint32ToBytes(hashLen0to24(data));
  }

  let h = len;
  let g = Math.imul(len, 0x9ae16a3b) >>> 0;
  let f = g;
  let a1 = fetch32(data, len - 8);
  let a2 = fetch32(data, len - 16);
  let a3 = fetch32(data, len - 12);
  let a4 = fetch32(data, len - 20);
  const a0 = fetch32(data, len - 4);

  h = rotl32(a0 + a1, 17) + fetch32(data, len - 12);
  g = h + a2;
  f = g + a3;

  let offset = 0;
  while (offset <= len - 20) {
    const b0 = fetch32(data, offset);
    const b1 = fetch32(data, offset + 4);
    const b2 = fetch32(data, offset + 8);
    const b3 = fetch32(data, offset + 12);
    const b4 = fetch32(data, offset + 16);
    h = rotl32(h + b0 + b3, 11) ^ rotl32(g + b1, 16);
    g = rotl32(g + b2 + b4, 15) ^ rotl32(f + b0, 21);
    f = rotl32(f + b1 + b3, 13);
    offset += 20;
  }

  return uint32ToBytes(hashLen16(hashLen16(h, g, 0xb492b66f) + f, a4, 0xc3a5c85c));
}

export function cityHash64(data: Uint8Array): Uint8Array {
  const len = data.length;
  if (len <= 16) {
    return uint64ToBytes(hashLen0to16_64(data));
  }

  let v = fetch64(data, 0) ^ 0x9ae16a3b2f90404fn;
  let w = fetch64(data, 8) ^ 0xb492b66fbe98f273n;
  const mul = 0x9ddfea08eb382d69n;

  v = (v * mul) % (2n ** 64n);
  w = (w * mul) % (2n ** 64n);

  if (len > 16) {
    const x = fetch64(data, 16);
    const y = len > 24 ? fetch64(data, 24) : 0n;
    v = (v ^ x) * mul % (2n ** 64n);
    w = (w ^ y) * mul % (2n ** 64n);
  }

  return uint64ToBytes(fmix64(v ^ w ^ BigInt(len)));
}

export function cityHash128(data: Uint8Array): Uint8Array {
  const h1bytes = cityHash64(data);
  const h1 = BigInt('0x' + Array.from(h1bytes).map(b => b.toString(16).padStart(2,'0')).join(''));
  const reversed = new Uint8Array(data).reverse();
  const h2bytes = cityHash64(reversed);
  const h2 = BigInt('0x' + Array.from(h2bytes).map(b => b.toString(16).padStart(2,'0')).join(''));
  const result = new Uint8Array(16);
  result.set(uint64ToBytes(h1), 0);
  result.set(uint64ToBytes(h2), 8);
  return result;
}

// ──────────── xxHash ────────────
export function xxHash32(data: Uint8Array, seed = 0): Uint8Array {
  const len = data.length;
  let h32: number;
  let offset = 0;

  if (len >= 16) {
    let v1 = (seed + 0x9e3779b1 + 0x85ebca77) >>> 0;
    let v2 = (seed + 0x85ebca77) >>> 0;
    let v3 = seed >>> 0;
    let v4 = (seed - 0x9e3779b1) >>> 0;

    while (offset <= len - 16) {
      v1 = Math.imul(rotl32(v1 + Math.imul(fetch32(data, offset), 0x85ebca77), 13), 0xc2b2ae3d) >>> 0;
      v2 = Math.imul(rotl32(v2 + Math.imul(fetch32(data, offset + 4), 0x85ebca77), 13), 0xc2b2ae3d) >>> 0;
      v3 = Math.imul(rotl32(v3 + Math.imul(fetch32(data, offset + 8), 0x85ebca77), 13), 0xc2b2ae3d) >>> 0;
      v4 = Math.imul(rotl32(v4 + Math.imul(fetch32(data, offset + 12), 0x85ebca77), 13), 0xc2b2ae3d) >>> 0;
      offset += 16;
    }
    h32 = rotl32(v1, 1) + rotl32(v2, 7) + rotl32(v3, 12) + rotl32(v4, 18);
  } else {
    h32 = (seed + 0x165667919) >>> 0;
  }

  h32 = (h32 + len) >>> 0;

  while (offset <= len - 4) {
    h32 = Math.imul(rotl32(h32 + Math.imul(fetch32(data, offset), 0x85ebca77), 17), 0xc2b2ae3d) >>> 0;
    offset += 4;
  }
  while (offset < len) {
    h32 = Math.imul(rotl32(h32 + (data[offset] & 0xff), 11), 0x4b1b9d9) >>> 0;
    offset += 1;
  }

  return uint32ToBytes(fmix32(h32));
}

export function xxHash64(data: Uint8Array, seed = 0): Uint8Array {
  const len = data.length;
  let h64: bigint;
  let offset = 0;

  if (len >= 32) {
    let v1 = BigInt(seed) + 0x9e3779b185ebca87n + 0xc2b2ae3d27d4eb4fn;
    let v2 = BigInt(seed) + 0xc2b2ae3d27d4eb4fn;
    let v3 = BigInt(seed);
    let v4 = BigInt(seed) - 0x9e3779b185ebca87n;

    while (offset <= len - 32) {
      const p1 = v1 + fetch64(data, offset) * 0xc2b2ae3d27d4eb4fn;
      v1 = ((p1 << 31n) | (p1 >> 33n)) * 0x9e3779b185ebca87n % (2n ** 64n);
      const p2 = v2 + fetch64(data, offset + 8) * 0xc2b2ae3d27d4eb4fn;
      v2 = ((p2 << 31n) | (p2 >> 33n)) * 0x9e3779b185ebca87n % (2n ** 64n);
      const p3 = v3 + fetch64(data, offset + 16) * 0xc2b2ae3d27d4eb4fn;
      v3 = ((p3 << 31n) | (p3 >> 33n)) * 0x9e3779b185ebca87n % (2n ** 64n);
      const p4 = v4 + fetch64(data, offset + 24) * 0xc2b2ae3d27d4eb4fn;
      v4 = ((p4 << 31n) | (p4 >> 33n)) * 0x9e3779b185ebca87n % (2n ** 64n);
      offset += 32;
    }
    h64 = ((v1 << 1n) | (v1 >> 63n)) + ((v2 << 7n) | (v2 >> 57n)) + ((v3 << 12n) | (v3 >> 52n)) + ((v4 << 18n) | (v4 >> 46n));
  } else {
    h64 = BigInt(seed) + 0x9e3779b185ebca87n;
  }

  h64 = (h64 + BigInt(len)) % (2n ** 64n);

  while (offset <= len - 8) {
    const k1 = fetch64(data, offset) * 0xc2b2ae3d27d4eb4fn % (2n ** 64n);
    const mixed = h64 ^ k1;
    h64 = (((mixed << 27n) | (mixed >> 37n)) * 0x9e3779b185ebca87n) % (2n ** 64n);
    offset += 8;
  }
  if (offset <= len - 4) {
    h64 = ((h64 ^ (BigInt(fetch32(data, offset)) << 32n)) * 0xc2b2ae3d27d4eb4fn) % (2n ** 64n);
    offset += 4;
  }
  while (offset < len) {
    h64 = ((h64 ^ BigInt(data[offset])) * 0x85ebca77c2b2ae63n) % (2n ** 64n);
    offset++;
  }

  return uint64ToBytes(fmix64(h64));
}

export function xxHash128(data: Uint8Array, seed = 0): Uint8Array {
  const h1bytes = xxHash64(data, seed);
  const h1 = BigInt('0x' + Array.from(h1bytes).map(b => b.toString(16).padStart(2,'0')).join(''));
  const h2bytes = xxHash64(data, seed + 1);
  const h2 = BigInt('0x' + Array.from(h2bytes).map(b => b.toString(16).padStart(2,'0')).join(''));
  const result = new Uint8Array(16);
  result.set(uint64ToBytes(h1), 0);
  result.set(uint64ToBytes(h2), 8);
  return result;
}
