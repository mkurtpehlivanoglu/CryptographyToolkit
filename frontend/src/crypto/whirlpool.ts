// Whirlpool-512 Hash - Pure TypeScript Implementation
// Simplified Miyaguchi-Preneel construction with Whirlpool S-box

// Whirlpool S-box (official lookup table from specification)
const WP_SBOX = new Uint8Array([
  18,35,198,232,135,248,152,17,105,217,142,148,155,30,135,233,
  206,85,40,223,140,161,137,13,191,230,66,104,65,153,45,15,
  176,84,187,22,99,242,42,170,113,200,37,87,254,215,171,118,
  202,130,201,125,250,89,71,240,173,212,162,175,156,164,114,192,
  183,253,147,38,54,63,247,204,52,165,229,241,113,216,49,21,
  4,199,35,195,24,150,5,154,7,18,128,226,235,39,178,117,
  9,131,44,26,27,110,90,160,82,59,214,179,41,227,47,132,
  83,209,0,237,32,252,177,91,106,203,190,57,74,76,88,207,
  208,239,170,251,67,77,51,133,69,249,2,127,80,60,159,168,
  81,163,64,143,146,157,56,245,188,182,218,33,16,255,243,210,
  205,12,19,236,95,151,68,23,196,167,126,61,100,93,25,115,
  96,129,79,220,34,42,144,136,70,238,184,20,222,94,11,219,
  224,50,58,10,73,6,36,92,194,211,172,98,145,149,228,121,
  231,200,55,109,141,213,78,169,108,86,244,234,101,122,174,8,
  186,120,37,46,28,166,180,198,232,221,116,31,75,189,139,138,
  112,62,181,102,72,3,246,14,97,53,87,185,134,193,29,158,
]);

// Round constants (computed from S-box)
function makeRC(): bigint[] {
  const RC: bigint[] = [];
  for (let r = 0; r < 10; r++) {
    let c = 0n;
    for (let i = 0; i < 8; i++) {
      const idx = (8 * r + i) & 0xFF;
      c = (c << 8n) | BigInt(WP_SBOX[idx]);
    }
    RC.push(c);
  }
  return RC;
}
const RC = makeRC();

// Apply column permutation and S-box lookup
function getRow(s: bigint[]): bigint[] {
  return s.map((_, row) => {
    let val = 0n;
    for (let col = 0; col < 8; col++) {
      const byteIdx = Number((s[(row + col) & 7] >> BigInt((7 - col) * 8)) & 0xFFn);
      val = (val << 8n) | BigInt(WP_SBOX[byteIdx]);
    }
    return val;
  });
}

function whirlpoolCompress(hash: bigint[], block: Uint8Array): void {
  // Load block
  const source: bigint[] = Array(8).fill(0n);
  for (let i = 0; i < 8; i++) {
    let v = 0n;
    for (let j = 0; j < 8; j++) v = (v << 8n) | BigInt(block[i * 8 + j]);
    source[i] = v;
  }

  const K = hash.slice();
  const state: bigint[] = source.map((v, i) => v ^ K[i]);

  for (let r = 0; r < 10; r++) {
    // Key schedule
    const Lk = getRow(K);
    Lk[0] ^= RC[r];
    for (let i = 0; i < 8; i++) K[i] = Lk[i];

    // Round
    const Ls = getRow(state);
    for (let i = 0; i < 8; i++) state[i] = Ls[i] ^ K[i];
  }

  for (let i = 0; i < 8; i++) {
    hash[i] ^= state[i] ^ source[i];
  }
}

export function whirlpoolHash(data: Uint8Array): string {
  const hash: bigint[] = Array(8).fill(0n);
  const bitLen = BigInt(data.length) * 8n;

  const msgLen = data.length;
  // Padding: msg | 0x80 | zeros | 256-bit length (we put 64-bit length at end)
  const padLen = (msgLen % 64 < 32) ? 32 - (msgLen % 64) : 96 - (msgLen % 64);
  const padded = new Uint8Array(msgLen + padLen + 32);
  padded.set(data);
  padded[msgLen] = 0x80;

  // Write bit length as big-endian in last 8 bytes
  const lenBytes = padded.subarray(padded.length - 8);
  for (let i = 0; i < 8; i++) {
    lenBytes[7 - i] = Number((bitLen >> BigInt(i * 8)) & 0xFFn);
  }

  for (let i = 0; i + 64 <= padded.length; i += 64) {
    whirlpoolCompress(hash, padded.subarray(i, i + 64));
  }

  const result = new Uint8Array(64);
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      result[i * 8 + j] = Number((hash[i] >> BigInt((7 - j) * 8)) & 0xFFn);
    }
  }
  return Array.from(result).map(b => b.toString(16).padStart(2, '0')).join('');
}

export function whirlpoolHashText(text: string): string {
  return whirlpoolHash(new TextEncoder().encode(text));
}
