// Script to generate TypeScript Snefru implementation from snefru.c
const fs = require('fs');
const path = require('path');

const content = fs.readFileSync(path.join(__dirname, 'snefru.c'), 'utf8');
const lines = content.split('\n');

const sboxRanges = [
  [225, 279], [282, 336], [339, 393], [396, 450],
  [453, 507], [510, 564], [567, 621], [624, 678],
  [681, 735], [738, 792], [795, 849], [852, 906],
  [909, 963], [966, 1020], [1023, 1077], [1080, 1134]
];

const sboxes = sboxRanges.map(([start, end]) => {
  const section = lines.slice(start - 1, end).join('\n');
  const regex = /0x([0-9a-fA-F]{8})L/g;
  const vals = [];
  let m;
  while ((m = regex.exec(section)) !== null) {
    vals.push('0x' + m[1].toUpperCase());
  }
  return vals;
});

sboxes.forEach((sb, i) => {
  if (sb.length !== 256) {
    console.error('SBox', i, 'has', sb.length, 'entries (expected 256)!');
    process.exit(1);
  }
});

const sboxLines = sboxes.map(sb => '  new Uint32Array([' + sb.join(',') + ']),').join('\n');

const tsContent = `// Pure TypeScript implementation of Snefru Hash
// Ported directly from snefru.c (Xerox Secure Hash Function, v2.5a, November 29, 1990)
// Copyright (c) Xerox Corporation 1989. All rights reserved.
// Derived from the Xerox Secure Hash Function.

// Constants matching C #defines
const INPUT_BLOCK_SIZE = 16;
const OUTPUT_BLOCK_SIZE = 4;
const CHUNK_SIZE = INPUT_BLOCK_SIZE - OUTPUT_BLOCK_SIZE; // 12 data words
const MASK = INPUT_BLOCK_SIZE - 1;                       // 15
const SECURITY_LEVEL = 8;
const SHIFT_TABLE = [16, 8, 16, 24];

// 16 x 256-entry S-Boxes extracted directly from snefru.c
const standardSBoxes: Uint32Array[] = [
${sboxLines}
];

// 32-bit unsigned rotate right (JavaScript bitwise ops are 32-bit signed)
function rotateRight(val: number, shift: number): number {
  return ((val >>> shift) | (val << (32 - shift))) >>> 0;
}

/**
 * Core Hash512: processes one 16-word block and writes OUTPUT_BLOCK_SIZE words.
 * The input array is [current_hash(4 words) | data_chunk(12 words)].
 */
function hash512(outputWords: Uint32Array, inputWords: Uint32Array): void {
  const block = new Uint32Array(INPUT_BLOCK_SIZE);
  for (let i = 0; i < INPUT_BLOCK_SIZE; i++) {
    block[i] = inputWords[i];
  }

  for (let index = 0; index < SECURITY_LEVEL; index++) {
    const sbox0 = standardSBoxes[2 * index];
    const sbox1 = standardSBoxes[2 * index + 1];

    for (let byteInWord = 0; byteInWord < 4; byteInWord++) {
      for (let i = 0; i < INPUT_BLOCK_SIZE; i++) {
        const next = (i + 1) & MASK;
        const last = (i + MASK) & MASK;
        const sbox = ((i >> 1) & 1) === 0 ? sbox0 : sbox1;
        const sbe = sbox[block[i] & 0xff] >>> 0;
        block[next] = (block[next] ^ sbe) >>> 0;
        block[last] = (block[last] ^ sbe) >>> 0;
      }
      const shift = SHIFT_TABLE[byteInWord];
      for (let i = 0; i < INPUT_BLOCK_SIZE; i++) {
        block[i] = rotateRight(block[i], shift);
      }
    }
  }

  for (let i = 0; i < OUTPUT_BLOCK_SIZE; i++) {
    outputWords[i] = (inputWords[i] ^ block[MASK - i]) >>> 0;
  }
}

/**
 * Converts 4 bytes from a Uint8Array to a big-endian 32-bit unsigned integer.
 */
function readBE32(buf: Uint8Array, offset: number): number {
  return (
    ((buf[offset] & 0xff) << 24) |
    ((buf[offset + 1] & 0xff) << 16) |
    ((buf[offset + 2] & 0xff) << 8) |
    (buf[offset + 3] & 0xff)
  ) >>> 0;
}

/**
 * Main Snefru-128 (8-pass) hash function.
 * Input: arbitrary-length Uint8Array
 * Output: 16-byte (128-bit) hash Uint8Array
 */
export async function snefruHash(data: Uint8Array): Promise<Uint8Array> {
  const chunkBytes = CHUNK_SIZE * 4; // 48 bytes of data per block

  // Hash state: 4 x 32-bit words, initialized to 0
  const hashState = new Uint32Array(OUTPUT_BLOCK_SIZE);
  const blockInput = new Uint32Array(INPUT_BLOCK_SIZE);

  let offset = 0;

  // Process complete 48-byte chunks
  while (offset + chunkBytes <= data.length) {
    for (let i = 0; i < OUTPUT_BLOCK_SIZE; i++) {
      blockInput[i] = hashState[i];
    }
    for (let i = 0; i < CHUNK_SIZE; i++) {
      blockInput[OUTPUT_BLOCK_SIZE + i] = readBE32(data, offset + i * 4);
    }
    hash512(hashState, blockInput);
    offset += chunkBytes;
  }

  // Final partial chunk - pad to 48 bytes then embed bit-length in last word
  const tempChunk = new Uint8Array(chunkBytes);
  const remaining = data.length - offset;
  for (let i = 0; i < remaining; i++) {
    tempChunk[i] = data[offset + i];
  }
  // Append bit-length of original message (big-endian) into bytes 44-47
  const totalBits = data.length * 8;
  tempChunk[44] = (totalBits >>> 24) & 0xff;
  tempChunk[45] = (totalBits >>> 16) & 0xff;
  tempChunk[46] = (totalBits >>> 8) & 0xff;
  tempChunk[47] = totalBits & 0xff;

  for (let i = 0; i < OUTPUT_BLOCK_SIZE; i++) {
    blockInput[i] = hashState[i];
  }
  for (let i = 0; i < CHUNK_SIZE; i++) {
    blockInput[OUTPUT_BLOCK_SIZE + i] = readBE32(tempChunk, i * 4);
  }
  hash512(hashState, blockInput);

  // Serialize 4 x uint32 -> 16 bytes (big-endian)
  const result = new Uint8Array(OUTPUT_BLOCK_SIZE * 4);
  for (let i = 0; i < OUTPUT_BLOCK_SIZE; i++) {
    result[i * 4 + 0] = (hashState[i] >>> 24) & 0xff;
    result[i * 4 + 1] = (hashState[i] >>> 16) & 0xff;
    result[i * 4 + 2] = (hashState[i] >>> 8) & 0xff;
    result[i * 4 + 3] = hashState[i] & 0xff;
  }
  return result;
}
`;

const srcDir = path.join(__dirname, 'src');
if (!fs.existsSync(srcDir)) {
  fs.mkdirSync(srcDir, { recursive: true });
}
fs.writeFileSync(path.join(srcDir, 'index.ts'), tsContent);
console.log('SUCCESS: Written packages/crypto-snefru/src/index.ts');
console.log('File size:', tsContent.length, 'characters');
