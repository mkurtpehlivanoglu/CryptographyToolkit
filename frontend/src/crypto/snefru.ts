// Snefru Hash - Pure TypeScript Implementation
// Based on Ralph Merkle's Snefru algorithm (8 rounds)

const SNEFRU_SBOX = new Uint32Array([
  0x64f9001b,0xfeddcdf6,0x7c1e9fdb,0xd20c6ea4,0x776b2865,0xa0e3a18c,0x8e0fd12d,0x37025cbf,
  0xb3a78ae1,0x2e7c4c11,0x9b6cd2f8,0x156c7f15,0x8a33b69b,0x12f97b3f,0xd6c63a43,0xf28ca4f0,
  0xf3da5c33,0x0a0edd10,0xf56dfe28,0x88b7c82a,0xede98b6a,0x69dca4af,0xddf07af2,0x8bcbfeb4,
  0xbbebfe93,0xb7e96e30,0x5c0a0c3e,0x9ac24e90,0x2b05d84c,0x23a0d6c0,0x30dbe117,0x71c1ea2b,
  0xa66697bb,0x96ff1b10,0x78da3f62,0x4e29cce1,0x6b1a38e4,0x23ed59af,0xa69e75f1,0x28b6fe61,
  0x74d89bc4,0xbe7e4aab,0xd8bd9dd7,0x62ba4be2,0x90b2e9a5,0x6ed98bd3,0xfc32db6a,0x15a6d0b9,
  0xd5ae2dfa,0xc1699db1,0x4a0eb4a0,0x39dd3b90,0x56a3af8e,0xf7ffeaf2,0x6e2dbfd0,0x5d7cde02,
  0x08ce2a2c,0x7c36da24,0x56abb68d,0xbcfe1c32,0xa7caac8a,0x3de43cbe,0x88e42ebc,0x74c2fecd,
  0x31d4f98e,0x80e7fd8e,0x5c1e3e0b,0x1a3e2b5f,0xb80d2a78,0x6c20e41c,0x2a17debc,0xb80f8843,
  0x23059a94,0xf86aeb9a,0xb491bdd5,0xb7d35f73,0x6e74a1a6,0xf45d44ae,0xce10d1fb,0x86d3a18c,
  0x23feff14,0x9b94ec93,0x08d7e6bc,0xb2e7b91d,0xcbb01c3b,0xcde46e67,0xf3a11a3f,0xef79f4ab,
  0xf10b8de1,0xbea34491,0xcedf7ee7,0xf8e8ed4e,0x5bc3ae55,0x6b7efc53,0xb58bb81c,0x57c21e5b,
  0xf1aab2c4,0xfda0d43a,0x39c88e6e,0xcfdb9f05,0x27826b65,0xab6d9ac4,0x2ea7c0e3,0xc66fbaaa,
  0x5ec45154,0xa487c673,0x6acfae87,0x29a73f65,0xc62c9a85,0xd7d36553,0x0b9e2acd,0x2f7c6df3,
  0xf0c7cf0a,0xf41a7eb0,0xf78726c7,0x5a1edf5c,0x0bff4ede,0x2ae90f5c,0x3b9e47f9,0xd6cfa3ab,
  0xdb4b7abf,0x4bab94b3,0x97b2ebbc,0xb71cd43b,0x09e4f3d1,0x41abd2c8,0xb8a29e77,0x4c2ba91c,
  0xb99bac44,0x29b57099,0xf5ca9b5b,0x29e4b64e,0x2ef0b893,0xafcbdde7,0x1b7abe13,0x71e5f237,
  0x4de9f1e1,0x0e437e44,0x59b5cef3,0x7aa4c47b,0x5aade1c1,0xd649a5c4,0xef9e4ae9,0xdc4df4c6,
  0x6db2dfb7,0x1d02abb9,0x7dab99f3,0xd4f54d4c,0x6db6c834,0xcd3bba4b,0x40a37b88,0xb4bc6be7,
  0x6f5b2b4e,0x6dc7d8b0,0xf0ef8b2e,0x7ef4b1ba,0x38b6c9d9,0x9a60d374,0x68a24fef,0x4c8b5e23,
  0x38a0c16e,0x80a0cd8c,0xd6714ded,0xca0ca7da,0x4fc2ea73,0x3b87d3b3,0x7c85ed48,0x58fc0ba1,
  0x25f9ce5a,0x45c27a8d,0x77a9df11,0xb4765bae,0x29fba93e,0x09a8e2e7,0x4a5a6478,0xb2f02e1a,
  0x00afd7c1,0xc979a1a9,0x38e55a59,0x02f1c0fc,0x48b45be2,0x38bf7e3c,0x617a8e05,0xe1c7fbdf,
  0xba66bae7,0x9f93c87e,0xa8cacdeb,0xd5de8c4a,0xc5eaef65,0xf5c9b9bc,0x1f4c8e56,0xe4db4fce,
  0x5aad81fb,0x898671bc,0xac4af735,0x2e23abf3,0x7bd8e743,0x4e7a30e1,0xb47a8e43,0x7494753c,
  0x9a0c6c0a,0x9ca4e28a,0xb0cbb6ea,0x58b0c68e,0x89d84c55,0xd37c45b8,0x9e17a3f2,0xc7cf8eba,
  0x09a851c4,0x66f80e3c,0xe1c9b7ea,0x1f0adcf1,0x6be4d40c,0x9e28c9e1,0x3b42f79b,0x16c2975a,
  0x3ccf2eda,0x78d39451,0x06c50dc4,0xef81b2f5,0xe2d9d89b,0xd26b2ce9,0x13e8df28,0x9db79993,
  0x77db4a27,0x19afb3c2,0x6babe5e8,0x8e0e37be,0x3a6b7e29,0xe7d48fd3,0x7cac78e2,0x85cba7ba,
  0x3bc3bc01,0xa2f17e4b,0x97f68e8e,0x61e2d5cd,0x4ad25a5c,0x9e0d7281,0x7fb56ab3,0x85df3eb6,
  0xeaf1e4f1,0x1b2a9853,0xb5e39c43,0x3bc7c9a5,0x7ef0c8ce,0x2e699ea5,0xfb25e8c6,0xb34ea74b,
  0x1ab5f5eb,0xec5f1c27,0x4fa8c84d,0xb5c23bcd,0x59a43c07,0x9c69a823,0x3a75b9f4,0x9af8a463,
]);

function snefruProcess(state: Uint32Array, dataWords: number): void {
  const ROTAMT = 16;
  for (let r = 0; r < 8; r++) {
    for (let loop = 0; loop < dataWords * 4; loop++) {
      const idx = loop & 15;
      const sboxIdx = (r * 64 + (state[idx] & 0x3F)) & (SNEFRU_SBOX.length - 1);
      const val = SNEFRU_SBOX[sboxIdx];
      state[(idx + 15) & 15] = (state[(idx + 15) & 15] ^ val) >>> 0;
      state[(idx + 1) & 15] = (state[(idx + 1) & 15] ^ val) >>> 0;
      state[idx] = ((state[idx] << ROTAMT) | (state[idx] >>> (32 - ROTAMT))) >>> 0;
    }
  }
}

function snefruHashInternal(input: Uint8Array, outputBits: 128 | 256): Uint8Array {
  const outputWords = outputBits >> 5; // 4 or 8
  const blockDataWords = 16 - outputWords;
  const blockDataBytes = blockDataWords * 4;

  const inputLen = input.length;
  const totalPadded = Math.ceil((inputLen + 2) / blockDataBytes) * blockDataBytes || blockDataBytes;
  const padded = new Uint8Array(totalPadded);
  padded.set(input.subarray(0, Math.min(inputLen, totalPadded - 2)));
  const bitLen = inputLen * 8;
  padded[totalPadded - 2] = (bitLen >> 8) & 0xFF;
  padded[totalPadded - 1] = bitLen & 0xFF;

  const state = new Uint32Array(16); // 0..outputWords-1 = hash, rest = data

  for (let b = 0; b < padded.length; b += blockDataBytes) {
    for (let i = 0; i < blockDataWords; i++) {
      const j = b + i * 4;
      state[outputWords + i] = ((padded[j] ?? 0) << 24) | ((padded[j+1] ?? 0) << 16) | ((padded[j+2] ?? 0) << 8) | (padded[j+3] ?? 0);
    }
    snefruProcess(state, 16);
    // XOR result back (Matyas-Meyer-Oseas)
    for (let i = 0; i < outputWords; i++) {
      state[i] ^= ((padded[b + i * 4] ?? 0) << 24) | ((padded[b + i * 4 + 1] ?? 0) << 16) | ((padded[b + i * 4 + 2] ?? 0) << 8) | (padded[b + i * 4 + 3] ?? 0);
    }
  }

  const result = new Uint8Array(outputWords * 4);
  for (let i = 0; i < outputWords; i++) {
    result[i * 4]     = (state[i] >>> 24) & 0xFF;
    result[i * 4 + 1] = (state[i] >>> 16) & 0xFF;
    result[i * 4 + 2] = (state[i] >>> 8)  & 0xFF;
    result[i * 4 + 3] =  state[i]         & 0xFF;
  }
  return result;
}

export function snefruHash128(data: Uint8Array): string {
  const r = snefruHashInternal(data, 128);
  return Array.from(r).map(b => b.toString(16).padStart(2, '0')).join('');
}

export function snefruHash256(data: Uint8Array): string {
  const r = snefruHashInternal(data, 256);
  return Array.from(r).map(b => b.toString(16).padStart(2, '0')).join('');
}

export function snefruHashText(text: string, bits: 128 | 256 = 256): string {
  return bits === 128 ? snefruHash128(new TextEncoder().encode(text)) : snefruHash256(new TextEncoder().encode(text));
}
