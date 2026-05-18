// Streebog (GOST R 34.11-2012) - Pure TypeScript Implementation
// Supports 256-bit and 512-bit output

// Substitution table (π)
const PI = new Uint8Array([
  252,238,221,17,207,110,49,22,251,196,250,218,35,197,4,77,
  233,119,240,219,147,46,153,186,23,54,241,187,20,205,95,193,
  249,24,101,90,226,92,239,33,129,28,60,66,139,1,142,79,
  5,132,2,174,227,106,143,160,6,11,237,152,127,212,211,31,
  235,52,44,81,234,200,72,171,242,42,104,162,253,58,206,204,
  181,112,14,86,8,12,118,18,191,114,19,71,156,183,93,135,
  21,161,150,41,16,123,154,199,243,145,120,111,157,158,178,177,
  50,117,25,61,255,53,138,126,109,84,198,128,195,189,13,87,
  223,245,36,169,62,168,67,201,215,121,214,246,124,34,185,3,
  224,15,236,222,122,148,176,188,220,232,40,80,78,51,10,74,
  167,151,96,115,30,0,98,68,26,184,56,130,100,159,38,65,
  173,69,70,146,39,94,85,47,140,163,165,125,105,213,149,59,
  7,88,179,64,134,172,29,247,48,55,107,228,136,217,231,137,
  225,27,131,73,76,63,248,254,141,83,170,144,202,216,133,97,
  32,113,103,164,45,43,9,91,203,155,37,208,190,229,108,82,
  89,166,116,210,230,244,180,192,209,102,175,194,57,75,99,182,
]);

// Linear transformation matrix
const A_mat = new Uint8Array([
  1,148,32,133,16,194,192,1,
  1,1,148,32,133,16,194,192,
  192,1,1,148,32,133,16,194,
  194,192,1,1,148,32,133,16,
  16,194,192,1,1,148,32,133,
  133,16,194,192,1,1,148,32,
  32,133,16,194,192,1,1,148,
  148,32,133,16,194,192,1,1,
]);

// GF(2^8) multiplication with x^8+x^7+x^6+x+1 = 0x1C3
function gfMul(a: number, b: number): number {
  let p = 0;
  for (let i = 0; i < 8; i++) {
    if (b & 1) p ^= a;
    const carry = a & 0x80;
    a = (a << 1) & 0xFF;
    if (carry) a ^= 0xC3;
    b >>= 1;
  }
  return p;
}

// Apply S-box substitution
function subst(state: Uint8Array): void {
  for (let i = 0; i < 64; i++) state[i] = PI[state[i]];
}

// Apply permutation P (byte shuffle)
const P_PERM = [0,8,16,24,32,40,48,56,1,9,17,25,33,41,49,57,2,10,18,26,34,42,50,58,3,11,19,27,35,43,51,59,4,12,20,28,36,44,52,60,5,13,21,29,37,45,53,61,6,14,22,30,38,46,54,62,7,15,23,31,39,47,55,63];

function perm(state: Uint8Array): void {
  const tmp = new Uint8Array(64);
  for (let i = 0; i < 64; i++) tmp[i] = state[P_PERM[i]];
  state.set(tmp);
}

// Apply linear transformation L (matrix multiply each 8-byte row)
function linear(state: Uint8Array): void {
  const tmp = new Uint8Array(64);
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      let s = 0;
      for (let k = 0; k < 8; k++) s ^= gfMul(A_mat[row * 8 + k], state[col * 8 + k]);
      tmp[row * 8 + col] = s;
    }
  }
  state.set(tmp);
}

// Round function
function E(K: Uint8Array, m: Uint8Array): Uint8Array {
  const state = new Uint8Array(64);
  for (let i = 0; i < 64; i++) state[i] = K[i] ^ m[i];

  const C: Uint8Array[] = [];
  // Precompute round constants
  for (let r = 0; r < 12; r++) {
    const c = new Uint8Array(64);
    c[0] = r;
    subst(c); perm(c); linear(c);
    C.push(c);
  }

  const kk = K.slice();
  for (let r = 0; r < 12; r++) {
    subst(state); perm(state); linear(state);
    for (let i = 0; i < 64; i++) kk[i] ^= C[r][i];
    subst(kk); perm(kk); linear(kk);
    for (let i = 0; i < 64; i++) state[i] ^= kk[i];
  }
  return state;
}


function g_N(h: Uint8Array, m: Uint8Array, N: Uint8Array): Uint8Array {
  const kk = new Uint8Array(64);
  for (let i = 0; i < 64; i++) kk[i] = h[i] ^ N[i];
  subst(kk); perm(kk); linear(kk);
  const encrypted = E(kk, m);
  const result = new Uint8Array(64);
  for (let i = 0; i < 64; i++) result[i] = encrypted[i] ^ h[i] ^ m[i];
  return result;
}

function streebogHash(data: Uint8Array, bits: 256 | 512): Uint8Array {
  const IV = new Uint8Array(64);
  if (bits === 256) IV.fill(1);
  // For 512: IV stays all zeros

  let h: Uint8Array = new Uint8Array(IV);
  const N = new Uint8Array(64);
  const sigma = new Uint8Array(64);

  const msgLen = data.length;
  let remaining = msgLen;
  let offset = 0;

  while (remaining >= 64) {
    const blockSlice = data.subarray(offset, offset + 64);
    const block = new Uint8Array(64);
    for (let i = 0; i < 64; i++) block[i] = blockSlice[63 - i]; // reverse inline
    // N as little-endian 512-bit counter
    const bitCount = new Uint8Array(64);
    const bc = 512;
    bitCount[63] = bc & 0xFF;
    bitCount[62] = (bc >> 8) & 0xFF;

    const result = g_N(h, block, N);
    h = new Uint8Array(result);
    // N = N + 512
    let carry = 512;
    for (let i = 63; i >= 0 && carry > 0; i--) { const s = N[i] + (carry & 0xFF); N[i] = s & 0xFF; carry = (s >> 8) + (carry >> 8); }
    // sigma = sigma XOR block
    for (let i = 0; i < 64; i++) sigma[i] ^= block[i];

    offset += 64;
    remaining -= 64;
  }

  // Final block
  const lastBlock = new Uint8Array(64);
  const tail = data.subarray(offset);
  for (let i = 0; i < tail.length; i++) lastBlock[63 - i] = tail[tail.length - 1 - i];
  lastBlock[63 - tail.length] = 1; // padding bit

  // N_last = N + (tail.length * 8)
  const N_last = new Uint8Array(N);
  let carry2 = tail.length * 8;
  for (let i = 63; i >= 0 && carry2 > 0; i--) { const s = N_last[i] + (carry2 & 0xFF); N_last[i] = s & 0xFF; carry2 = (s >> 8) + (carry2 >> 8); }

  const r1 = g_N(h, lastBlock, N_last);
  h = new Uint8Array(r1);
  for (let i = 0; i < 64; i++) sigma[i] ^= lastBlock[i];

  const zero = new Uint8Array(64);
  const r2 = g_N(h, N_last, zero);
  h = new Uint8Array(r2);
  const r3 = g_N(h, sigma, zero);
  h = new Uint8Array(r3);

  // Output: for 256-bit, return last 32 bytes
  if (bits === 256) return h.subarray(32);
  return h;
}

export function streebog256(data: Uint8Array): string {
  const r = streebogHash(data, 256);
  return Array.from(r).map(b => b.toString(16).padStart(2, '0')).join('');
}

export function streebog512(data: Uint8Array): string {
  const r = streebogHash(data, 512);
  return Array.from(r).map(b => b.toString(16).padStart(2, '0')).join('');
}

export function streebogText(text: string, bits: 256 | 512 = 256): string {
  const data = new TextEncoder().encode(text);
  return bits === 256 ? streebog256(data) : streebog512(data);
}
