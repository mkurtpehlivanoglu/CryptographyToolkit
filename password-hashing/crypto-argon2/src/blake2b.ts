// Pure TS Blake2b-512 for Argon2 initial hashing

const IV = [
  0x6a09e667f3bcc908n, 0xbb67ae8584caa73bn,
  0x3c6ef372fe94f82bn, 0xa54ff53a5f1d36f1n,
  0x510e527fade682d1n, 0x9b05688c2b3e6c1fn,
  0x1f83d9abfb41bd6bn, 0x5be0cd19137e2179n
];

const SIGMA = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  [14, 10, 4, 8, 9, 15, 13, 6, 1, 12, 0, 2, 11, 7, 5, 3],
  [11, 8, 12, 0, 5, 2, 15, 13, 10, 14, 3, 6, 7, 1, 9, 4],
  [7, 9, 3, 1, 13, 12, 11, 14, 2, 6, 5, 10, 4, 0, 15, 8],
  [9, 0, 5, 7, 2, 4, 10, 15, 14, 1, 11, 12, 6, 8, 3, 13],
  [2, 12, 6, 10, 0, 11, 8, 3, 4, 13, 7, 5, 15, 14, 1, 9],
  [12, 5, 1, 15, 14, 13, 4, 10, 0, 7, 6, 3, 9, 2, 8, 11],
  [13, 11, 7, 14, 12, 1, 3, 9, 5, 0, 15, 4, 8, 6, 2, 10],
  [6, 15, 14, 9, 11, 3, 0, 8, 12, 2, 13, 7, 1, 4, 10, 5],
  [10, 2, 8, 4, 7, 6, 1, 5, 15, 11, 9, 14, 3, 12, 13, 0],
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  [14, 10, 4, 8, 9, 15, 13, 6, 1, 12, 0, 2, 11, 7, 5, 3]
];

function rotr64(x: bigint, c: bigint) {
  return ((x >> c) | (x << (64n - c))) & 0xffffffffffffffffn;
}

export function blake2b(data: Uint8Array, outlen: number): Uint8Array {
  const h = IV.slice();
  h[0] ^= 0x01010000n ^ BigInt(outlen);

  let offset = 0;
  let t0 = 0n;
  let t1 = 0n;

  const v = new Array<bigint>(16).fill(0n);
  const m = new Array<bigint>(16).fill(0n);

  function compress(isLast: boolean) {
    for (let i = 0; i < 8; i++) v[i] = h[i];
    for (let i = 0; i < 8; i++) v[i + 8] = IV[i];

    v[12] ^= t0;
    v[13] ^= t1;
    if (isLast) v[14] ^= 0xffffffffffffffffn;

    function G(a: number, b: number, c: number, d: number, x: bigint, y: bigint) {
      v[a] = (v[a] + v[b] + x) & 0xffffffffffffffffn;
      v[d] = rotr64(v[d] ^ v[a], 32n);
      v[c] = (v[c] + v[d]) & 0xffffffffffffffffn;
      v[b] = rotr64(v[b] ^ v[c], 24n);
      v[a] = (v[a] + v[b] + y) & 0xffffffffffffffffn;
      v[d] = rotr64(v[d] ^ v[a], 16n);
      v[c] = (v[c] + v[d]) & 0xffffffffffffffffn;
      v[b] = rotr64(v[b] ^ v[c], 63n);
    }

    for (let r = 0; r < 12; r++) {
      const s = SIGMA[r];
      G(0, 4, 8, 12, m[s[0]], m[s[1]]);
      G(1, 5, 9, 13, m[s[2]], m[s[3]]);
      G(2, 6, 10, 14, m[s[4]], m[s[5]]);
      G(3, 7, 11, 15, m[s[6]], m[s[7]]);
      G(0, 5, 10, 15, m[s[8]], m[s[9]]);
      G(1, 6, 11, 12, m[s[10]], m[s[11]]);
      G(2, 7, 8, 13, m[s[12]], m[s[13]]);
      G(3, 4, 9, 14, m[s[14]], m[s[15]]);
    }

    for (let i = 0; i < 8; i++) h[i] = (h[i] ^ v[i] ^ v[i + 8]);
  }

  const remaining = data.length;
  let blocks = Math.floor(remaining / 128);
  if (remaining % 128 === 0 && remaining > 0) blocks--;

  let p = 0;
  for (let i = 0; i < blocks; i++) {
    t0 = (t0 + 128n) & 0xffffffffffffffffn;
    if (t0 < 128n) t1 = (t1 + 1n) & 0xffffffffffffffffn;

    for (let j = 0; j < 16; j++) {
      let word = 0n;
      for (let k = 0; k < 8; k++) {
        word |= BigInt(data[p + j * 8 + k]) << BigInt(k * 8);
      }
      m[j] = word;
    }
    p += 128;
    compress(false);
  }

  const lastLen = remaining - p;
  t0 = (t0 + BigInt(lastLen)) & 0xffffffffffffffffn;
  if (t0 < BigInt(lastLen)) t1 = (t1 + 1n) & 0xffffffffffffffffn;

  const lastBlock = new Uint8Array(128);
  lastBlock.set(data.subarray(p));
  for (let j = 0; j < 16; j++) {
    let word = 0n;
    for (let k = 0; k < 8; k++) {
      word |= BigInt(lastBlock[j * 8 + k]) << BigInt(k * 8);
    }
    m[j] = word;
  }
  compress(true);

  const out = new Uint8Array(outlen);
  let outPtr = 0;
  for (let i = 0; i < h.length && outPtr < outlen; i++) {
    for (let k = 0n; k < 8n && outPtr < outlen; k++) {
      out[outPtr++] = Number((h[i] >> (k * 8n)) & 0xffn);
    }
  }

  return out;
}
