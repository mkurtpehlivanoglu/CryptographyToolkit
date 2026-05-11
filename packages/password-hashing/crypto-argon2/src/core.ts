import { blake2b } from './blake2b';

function rotr64(x: bigint, c: bigint): bigint {
  return ((x >> c) | (x << (64n - c))) & 0xffffffffffffffffn;
}

function G(v: bigint[], a: number, b: number, c: number, d: number) {
  const v_a = v[a];
  const v_b = v[b];
  const v_c = v[c];
  const v_d = v[d];
  
  const a1 = (v_a + v_b + 2n * (v_a & 0xffffffffn) * (v_b & 0xffffffffn)) & 0xffffffffffffffffn;
  const d1 = rotr64(v_d ^ a1, 32n);
  const c1 = (v_c + d1 + 2n * (v_c & 0xffffffffn) * (d1 & 0xffffffffn)) & 0xffffffffffffffffn;
  const b1 = rotr64(v_b ^ c1, 24n);
  
  const a2 = (a1 + b1 + 2n * (a1 & 0xffffffffn) * (b1 & 0xffffffffn)) & 0xffffffffffffffffn;
  const d2 = rotr64(d1 ^ a2, 16n);
  const c2 = (c1 + d2 + 2n * (c1 & 0xffffffffn) * (d2 & 0xffffffffn)) & 0xffffffffffffffffn;
  const b2 = rotr64(b1 ^ c2, 63n);

  v[a] = a2;
  v[b] = b2;
  v[c] = c2;
  v[d] = d2;
}

function P(v: bigint[], v0: number, v1: number, v2: number, v3: number, v4: number, v5: number, v6: number, v7: number, v8: number, v9: number, v10: number, v11: number, v12: number, v13: number, v14: number, v15: number) {
  G(v, v0, v4, v8, v12);
  G(v, v1, v5, v9, v13);
  G(v, v2, v6, v10, v14);
  G(v, v3, v7, v11, v15);
  G(v, v0, v5, v10, v15);
  G(v, v1, v6, v11, v12);
  G(v, v2, v7, v8, v13);
  G(v, v3, v4, v9, v14);
}

export function mixBlock(X: bigint[], Y: bigint[]): bigint[] {
  const Z = new Array<bigint>(128);
  for (let i = 0; i < 128; i++) {
    Z[i] = X[i] ^ Y[i];
  }

  // Row mixing
  for (let i = 0; i < 8; i++) {
    const base = 16 * i;
    P(Z, base+0, base+1, base+2, base+3, base+4, base+5, base+6, base+7, base+8, base+9, base+10, base+11, base+12, base+13, base+14, base+15);
  }

  // Column mixing
  for (let j = 0; j < 8; j++) {
    const base = 2 * j;
    P(Z, base+0, base+1, base+16, base+17, base+32, base+33, base+48, base+49, base+64, base+65, base+80, base+81, base+96, base+97, base+112, base+113);
  }

  const out = new Array<bigint>(128);
  for (let i = 0; i < 128; i++) {
    out[i] = Z[i] ^ (X[i] ^ Y[i]);
  }
  return out;
}

export function write32LE(val: number): Uint8Array {
  const buf = new Uint8Array(4);
  buf[0] = val & 0xff;
  buf[1] = (val >> 8) & 0xff;
  buf[2] = (val >> 16) & 0xff;
  buf[3] = (val >>> 24) & 0xff;
  return buf;
}

export function H_prime(data: Uint8Array, outlen: number): Uint8Array {
  if (outlen <= 64) {
    const buf = new Uint8Array(4 + data.length);
    buf.set(write32LE(outlen), 0);
    buf.set(data, 4);
    return blake2b(buf, outlen);
  }
  
  const buf = new Uint8Array(4 + data.length);
  buf.set(write32LE(outlen), 0);
  buf.set(data, 4);
  
  let V = blake2b(buf, 64);
  const out = new Uint8Array(outlen);
  
  let r = Math.ceil(outlen / 32) - 2;
  let outPtr = 0;
  
  for (let i = 0; i < r; i++) {
    out.set(V.subarray(0, 32), outPtr);
    outPtr += 32;
    V = blake2b(V, 64);
  }
  
  const remaining = outlen - outPtr;
  const lastV = blake2b(V, remaining);
  out.set(lastV, outPtr);
  
  return out;
}

export function blockToBytes(B: bigint[]): Uint8Array {
  const bytes = new Uint8Array(1024);
  let p = 0;
  for (let i = 0; i < 128; i++) {
    const w = B[i];
    for (let k = 0n; k < 8n; k++) {
      bytes[p++] = Number((w >> (k * 8n)) & 0xffn);
    }
  }
  return bytes;
}

export function bytesToBlock(bytes: Uint8Array, offset: number): bigint[] {
  const B = new Array<bigint>(128);
  for (let i = 0; i < 128; i++) {
    let word = 0n;
    for (let k = 0; k < 8; k++) {
      word |= BigInt(bytes[offset + i * 8 + k]) << BigInt(k * 8);
    }
    B[i] = word;
  }
  return B;
}

export function extractJ1J2(blockBytes: Uint8Array): { J1: number, J2: number } {
  // First 32-bit is J1, next 32-bit is J2
  const J1 = blockBytes[0] | (blockBytes[1] << 8) | (blockBytes[2] << 16) | (blockBytes[3] << 24);
  const J2 = blockBytes[4] | (blockBytes[5] << 8) | (blockBytes[6] << 16) | (blockBytes[7] << 24);
  return { J1: J1 >>> 0, J2: J2 >>> 0 }; // return unsigned 32-bit
}
