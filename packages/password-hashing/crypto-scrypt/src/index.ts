// Scrypt password hashing — TypeScript adaptation
// Original sources:
//   SHA256 + PBKDF2: scrypt-async-js (https://github.com/dchest/scrypt-async-js)
//   Scrypt core: scryptsy (https://www.npmjs.com/package/scryptsy)

const MAX_VALUE = 0x7fffffff;

// ── SHA-256 ──────────────────────────────────────────────────────────────────

function sha256(m: number[]): number[] {
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b,
    0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01,
    0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7,
    0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
    0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152,
    0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc,
    0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819,
    0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08,
    0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f,
    0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  function blocks(p: number[]): void {
    let off = 0;
    let len = p.length;
    while (len >= 64) {
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      let u: number, t1: number, t2: number;

      for (let i = 0; i < 16; i++) {
        const j = off + i * 4;
        w[i] = ((p[j] & 0xff) << 24) | ((p[j + 1] & 0xff) << 16) |
                ((p[j + 2] & 0xff) << 8) | (p[j + 3] & 0xff);
      }
      for (let i = 16; i < 64; i++) {
        u = w[i - 2];
        t1 = ((u >>> 17) | (u << 15)) ^ ((u >>> 19) | (u << 13)) ^ (u >>> 10);
        u = w[i - 15];
        t2 = ((u >>> 7) | (u << 25)) ^ ((u >>> 18) | (u << 14)) ^ (u >>> 3);
        w[i] = (((t1 + w[i - 7]) | 0) + ((t2 + w[i - 16]) | 0)) | 0;
      }
      for (let i = 0; i < 64; i++) {
        t1 = ((((((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^
               ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g))) | 0) +
              ((h + ((K[i] + w[i]) | 0)) | 0)) | 0;
        t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^
               ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
      h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
      off += 64;
      len -= 64;
    }
  }

  blocks(m);

  const bytesLeft = m.length % 64;
  const bitLenHi = (m.length / 0x20000000) | 0;
  const bitLenLo = m.length << 3;
  const numZeros = bytesLeft < 56 ? 56 : 120;
  const p = m.slice(m.length - bytesLeft, m.length);

  p.push(0x80);
  for (let i = bytesLeft + 1; i < numZeros; i++) p.push(0);
  p.push((bitLenHi >>> 24) & 0xff, (bitLenHi >>> 16) & 0xff,
          (bitLenHi >>> 8) & 0xff, (bitLenHi >>> 0) & 0xff,
          (bitLenLo >>> 24) & 0xff, (bitLenLo >>> 16) & 0xff,
          (bitLenLo >>> 8) & 0xff, (bitLenLo >>> 0) & 0xff);
  blocks(p);

  return [
    (h0 >>> 24) & 0xff, (h0 >>> 16) & 0xff, (h0 >>> 8) & 0xff, h0 & 0xff,
    (h1 >>> 24) & 0xff, (h1 >>> 16) & 0xff, (h1 >>> 8) & 0xff, h1 & 0xff,
    (h2 >>> 24) & 0xff, (h2 >>> 16) & 0xff, (h2 >>> 8) & 0xff, h2 & 0xff,
    (h3 >>> 24) & 0xff, (h3 >>> 16) & 0xff, (h3 >>> 8) & 0xff, h3 & 0xff,
    (h4 >>> 24) & 0xff, (h4 >>> 16) & 0xff, (h4 >>> 8) & 0xff, h4 & 0xff,
    (h5 >>> 24) & 0xff, (h5 >>> 16) & 0xff, (h5 >>> 8) & 0xff, h5 & 0xff,
    (h6 >>> 24) & 0xff, (h6 >>> 16) & 0xff, (h6 >>> 8) & 0xff, h6 & 0xff,
    (h7 >>> 24) & 0xff, (h7 >>> 16) & 0xff, (h7 >>> 8) & 0xff, h7 & 0xff,
  ];
}

// ── PBKDF2-HMAC-SHA256 (1 iteration) ─────────────────────────────────────────

function pbkdf2HmacSha256OneIter(password: number[], salt: number[], dkLen: number): number[] {
  const pwd = password.length <= 64 ? password : sha256(password);
  const innerLen = 64 + salt.length + 4;
  const inner = new Array<number>(innerLen);
  const outerKey = new Array<number>(64);

  for (let i = 0; i < 64; i++) inner[i] = 0x36;
  for (let i = 0; i < pwd.length; i++) inner[i] ^= pwd[i];
  for (let i = 0; i < salt.length; i++) inner[64 + i] = salt[i];
  for (let i = innerLen - 4; i < innerLen; i++) inner[i] = 0;

  for (let i = 0; i < 64; i++) outerKey[i] = 0x5c;
  for (let i = 0; i < pwd.length; i++) outerKey[i] ^= pwd[i];

  function incrementCounter(): void {
    for (let i = innerLen - 1; i >= innerLen - 4; i--) {
      inner[i]++;
      if (inner[i] <= 0xff) return;
      inner[i] = 0;
    }
  }

  let dk: number[] = [];
  let remaining = dkLen;
  while (remaining >= 32) {
    incrementCounter();
    dk = dk.concat(sha256(outerKey.concat(sha256(inner))));
    remaining -= 32;
  }
  if (remaining > 0) {
    incrementCounter();
    dk = dk.concat(sha256(outerKey.concat(sha256(inner))).slice(0, remaining));
  }
  return dk;
}

// ── Scrypt internals ──────────────────────────────────────────────────────────

function rot32(a: number, b: number): number {
  return (a << b) | (a >>> (32 - b));
}

function salsa20_8(B: Uint32Array, x: Uint32Array): void {
  for (let i = 0; i < 16; i++) x[i] = B[i];
  for (let i = 8; i > 0; i -= 2) {
    x[4]  ^= rot32(x[0]  + x[12], 7);  x[8]  ^= rot32(x[4]  + x[0],  9);
    x[12] ^= rot32(x[8]  + x[4], 13);  x[0]  ^= rot32(x[12] + x[8], 18);
    x[9]  ^= rot32(x[5]  + x[1],  7);  x[13] ^= rot32(x[9]  + x[5],  9);
    x[1]  ^= rot32(x[13] + x[9], 13);  x[5]  ^= rot32(x[1]  + x[13], 18);
    x[14] ^= rot32(x[10] + x[6],  7);  x[2]  ^= rot32(x[14] + x[10], 9);
    x[6]  ^= rot32(x[2]  + x[14], 13); x[10] ^= rot32(x[6]  + x[2], 18);
    x[3]  ^= rot32(x[15] + x[11], 7);  x[7]  ^= rot32(x[3]  + x[15], 9);
    x[11] ^= rot32(x[7]  + x[3], 13);  x[15] ^= rot32(x[11] + x[7], 18);
    x[1]  ^= rot32(x[0]  + x[3],  7);  x[2]  ^= rot32(x[1]  + x[0],  9);
    x[3]  ^= rot32(x[2]  + x[1], 13);  x[0]  ^= rot32(x[3]  + x[2], 18);
    x[6]  ^= rot32(x[5]  + x[4],  7);  x[7]  ^= rot32(x[6]  + x[5],  9);
    x[4]  ^= rot32(x[7]  + x[6], 13);  x[5]  ^= rot32(x[4]  + x[7], 18);
    x[11] ^= rot32(x[10] + x[9],  7);  x[8]  ^= rot32(x[11] + x[10], 9);
    x[9]  ^= rot32(x[8]  + x[11], 13); x[10] ^= rot32(x[9]  + x[8], 18);
    x[12] ^= rot32(x[15] + x[14], 7);  x[13] ^= rot32(x[12] + x[15], 9);
    x[14] ^= rot32(x[13] + x[12], 13); x[15] ^= rot32(x[14] + x[13], 18);
  }
  for (let i = 0; i < 16; i++) B[i] += x[i];
}

function blockxor(S: Uint32Array, Si: number, D: Uint32Array, len: number): void {
  for (let i = 0; i < len; i++) D[i] ^= S[Si + i];
}

function arraycopy32(src: Uint32Array, srcPos: number, dest: Uint32Array, destPos: number, length: number): void {
  for (let i = 0; i < length; i++) dest[destPos + i] = src[srcPos + i];
}

function blockmixSalsa8(BY: Uint32Array, Yi: number, r: number, x: Uint32Array, _X: Uint32Array): void {
  arraycopy32(BY, (2 * r - 1) * 16, _X, 0, 16);
  for (let i = 0; i < 2 * r; i++) {
    blockxor(BY, i * 16, _X, 16);
    salsa20_8(_X, x);
    arraycopy32(_X, 0, BY, Yi + i * 16, 16);
  }
  for (let i = 0; i < r; i++) arraycopy32(BY, Yi + i * 2 * 16, BY, i * 16, 16);
  for (let i = 0; i < r; i++) arraycopy32(BY, Yi + (i * 2 + 1) * 16, BY, (i + r) * 16, 16);
}

// ── Public API ────────────────────────────────────────────────────────────────

export interface ScryptParams {
  password: string;
  salt?: string;
  N?: number;
  r?: number;
  p?: number;
  dkLen?: number;
}

export function scryptSync(params: ScryptParams): Uint8Array {
  const { password, salt = 'scrypt-salt', N = 16384, r = 8, p = 1, dkLen = 64 } = params;

  if (N === 0 || (N & (N - 1)) !== 0) throw new Error('N must be a power of 2');
  if (N > MAX_VALUE / 128 / r) throw new Error('N too large');
  if (r > MAX_VALUE / 128 / p) throw new Error('r too large');

  const encoder = new TextEncoder();
  const passwordBytes = Array.from(encoder.encode(password));
  const saltBytes = Array.from(encoder.encode(salt));

  let b = pbkdf2HmacSha256OneIter(passwordBytes, saltBytes, p * 128 * r);
  const B = new Uint32Array(p * 32 * r);
  for (let i = 0; i < B.length; i++) {
    const j = i * 4;
    B[i] = ((b[j + 3] & 0xff) << 24) | ((b[j + 2] & 0xff) << 16) |
            ((b[j + 1] & 0xff) << 8) | (b[j] & 0xff);
  }

  const XY = new Uint32Array(64 * r);
  const V  = new Uint32Array(32 * r * N);
  const Yi = 32 * r;
  const x  = new Uint32Array(16);
  const _X = new Uint32Array(16);

  for (let i = 0; i < p; i++) {
    const Bi = i * 32 * r;
    arraycopy32(B, Bi, XY, 0, Yi);
    for (let j = 0; j < N; j++) {
      arraycopy32(XY, 0, V, j * Yi, Yi);
      blockmixSalsa8(XY, Yi, r, x, _X);
    }
    for (let j = 0; j < N; j++) {
      const offset = (2 * r - 1) * 16;
      const idx = XY[offset] & (N - 1);
      blockxor(V, idx * Yi, XY, Yi);
      blockmixSalsa8(XY, Yi, r, x, _X);
    }
    arraycopy32(XY, 0, B, Bi, Yi);
  }

  b = [];
  for (let i = 0; i < B.length; i++) {
    b.push(B[i] & 0xff, (B[i] >> 8) & 0xff, (B[i] >> 16) & 0xff, (B[i] >> 24) & 0xff);
  }

  return new Uint8Array(pbkdf2HmacSha256OneIter(passwordBytes, b, dkLen));
}

export async function runScryptHash(
  password: string,
  salt = 'scrypt-salt',
  N = 16384,
  r = 8,
  p = 1,
  dkLen = 64,
): Promise<string> {
  const result = scryptSync({ password, salt, N, r, p, dkLen });
  return Array.from(result)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}
