import { blake2b } from './blake2b';
import { H_prime, bytesToBlock, blockToBytes, mixBlock } from './core';
import { encodeBase64NoPad, decodeBase64NoPad } from './encoding';

export const ARGON2_DEFAULT_MEMORY = 65536; // 64 MB
export const ARGON2_DEFAULT_ITERATIONS = 3;
export const ARGON2_DEFAULT_PARALLELISM = 1;
export const ARGON2_SALT_BYTES = 16;
export const ARGON2_HASH_LENGTH = 32;

export function generateArgon2Salt(): Uint8Array {
  const salt = new Uint8Array(ARGON2_SALT_BYTES);
  crypto.getRandomValues(salt);
  return salt;
}

function write32LE(n: number, buf: Uint8Array, offset: number) {
  buf[offset] = n & 0xff;
  buf[offset + 1] = (n >> 8) & 0xff;
  buf[offset + 2] = (n >> 16) & 0xff;
  buf[offset + 3] = (n >>> 24) & 0xff;
}

function write64LE(num: number, buf: Uint8Array, offset: number) {
  let low = num % 4294967296;
  let high = Math.floor(num / 4294967296);
  buf[offset] = low & 0xff;
  buf[offset + 1] = (low >> 8) & 0xff;
  buf[offset + 2] = (low >> 16) & 0xff;
  buf[offset + 3] = (low >>> 24) & 0xff;
  buf[offset + 4] = high & 0xff;
  buf[offset + 5] = (high >> 8) & 0xff;
  buf[offset + 6] = (high >> 16) & 0xff;
  buf[offset + 7] = (high >>> 24) & 0xff;
}

export async function argon2Hash(
  password: string | Uint8Array,
  salt: Uint8Array,
  memorySize: number = ARGON2_DEFAULT_MEMORY,
  iterations: number = ARGON2_DEFAULT_ITERATIONS,
  parallelism: number = ARGON2_DEFAULT_PARALLELISM
): Promise<string> {
  const p = parallelism;
  const m = memorySize;
  const t = iterations;
  const T = ARGON2_HASH_LENGTH;

  // Let m' be m rounded down to a multiple of 4p
  const m_prime = Math.floor(m / (4 * p)) * (4 * p);
  const q = m_prime / p;
  const segment_length = q / 4;

  const pwd = typeof password === 'string' ? new TextEncoder().encode(password) : password;

  const h0_buf = new Uint8Array(24 + 4 + pwd.length + 4 + salt.length + 4 + 0 + 4 + 0);
  let offset = 0;
  write32LE(p, h0_buf, offset); offset += 4;
  write32LE(T, h0_buf, offset); offset += 4;
  write32LE(m, h0_buf, offset); offset += 4;
  write32LE(t, h0_buf, offset); offset += 4;
  write32LE(0x13, h0_buf, offset); offset += 4; // version
  write32LE(2, h0_buf, offset); offset += 4;    // type (Argon2id = 2)

  write32LE(pwd.length, h0_buf, offset); offset += 4;
  h0_buf.set(pwd, offset); offset += pwd.length;
  
  write32LE(salt.length, h0_buf, offset); offset += 4;
  h0_buf.set(salt, offset); offset += salt.length;

  write32LE(0, h0_buf, offset); offset += 4; // secret len = 0
  write32LE(0, h0_buf, offset); offset += 4; // AD len = 0

  const H0 = blake2b(h0_buf, 64);

  // Allocate memory matrix B as an array of lanes (p)
  // Each lane is an array of columns (q), each column is a 128-word block
  const B: bigint[][][] = Array.from({ length: p }, () => new Array(q));

  // 1. Initialize first two blocks of each lane
  for (let i = 0; i < p; i++) {
    const b0_input = new Uint8Array(64 + 4 + 4);
    b0_input.set(H0, 0);
    write32LE(0, b0_input, 64);
    write32LE(i, b0_input, 68);
    B[i][0] = bytesToBlock(H_prime(b0_input, 1024), 0);

    const b1_input = new Uint8Array(64 + 4 + 4);
    b1_input.set(H0, 0);
    write32LE(1, b1_input, 64);
    write32LE(i, b1_input, 68);
    B[i][1] = bytesToBlock(H_prime(b1_input, 1024), 0);
  }

  // 2. Iterate memory
  for (let pass = 0; pass < t; pass++) {
    for (let slice = 0; slice < 4; slice++) {
      for (let lane = 0; lane < p; lane++) {
        let current_pseudo_r = 0;
        let pseudo_block: bigint[] = [];

        let index_in_segment = 0;
        if (pass === 0 && slice === 0) {
          index_in_segment = 2; // skip first two blocks
        }

        for (; index_in_segment < segment_length; index_in_segment++) {
          const j = slice * segment_length + index_in_segment;
          const prev_j = (j === 0) ? q - 1 : j - 1;
          const prev_block = B[lane][prev_j];

          let J1: number, J2: number;

          // Argon2id logic: Argon2i for pass 0 and slice 0 or 1, else Argon2d
          if (pass === 0 && (slice === 0 || slice === 1)) {
            const needed_pseudo_r = Math.floor(index_in_segment / 128) + 1;
            if (needed_pseudo_r !== current_pseudo_r) {
              current_pseudo_r = needed_pseudo_r;
              const Z = new Uint8Array(1024);
              write64LE(pass, Z, 0);
              write64LE(lane, Z, 8);
              write64LE(slice, Z, 16);
              write64LE(m_prime, Z, 24);
              write64LE(t, Z, 32);
              write64LE(2, Z, 40); // 2 for Argon2id
              write64LE(current_pseudo_r, Z, 48);

              const Z_b = bytesToBlock(Z, 0);
              const zero_b = new Array<bigint>(128).fill(0n);
              const tmp = mixBlock(zero_b, Z_b);
              pseudo_block = mixBlock(zero_b, tmp);
            }
            const word = pseudo_block[index_in_segment % 128];
            J1 = Number(word & 0xffffffffn);
            J2 = Number((word >> 32n) & 0xffffffffn);
          } else {
            const word = prev_block[0];
            J1 = Number(word & 0xffffffffn);
            J2 = Number((word >> 32n) & 0xffffffffn);
          }

          const l = (pass === 0 && slice === 0) ? lane : (J2 % p);

          let W_size = 0;
          let start_pos = 0;

          if (pass === 0) {
            start_pos = 0;
            if (l === lane) {
              W_size = j;
            } else {
              W_size = slice * segment_length;
              if (index_in_segment === 0) W_size--;
            }
          } else {
            start_pos = (slice + 1) * segment_length % q;
            if (l === lane) {
              W_size = q - segment_length + index_in_segment;
            } else {
              W_size = q - segment_length;
              if (index_in_segment === 0) W_size--;
            }
          }

          const J1_n = BigInt(J1);
          const x_n = J1_n * J1_n;
          const x = x_n >> 32n;
          const y_n = BigInt(W_size) * x;
          const yy = y_n >> 32n;
          const zz = W_size - 1 - Number(yy);
          const z = (start_pos + zz) % q;

          const ref_block = B[l][z];
          const new_block = mixBlock(prev_block, ref_block);

          if (pass > 0) {
            for (let k = 0; k < 128; k++) {
              B[lane][j][k] ^= new_block[k];
            }
          } else {
            B[lane][j] = new_block;
          }
        }
      }
    }
    
    // Simulate async unblocking to avoid freezing browser on high t/m
    await new Promise(resolve => setTimeout(resolve, 0));
  }

  const C = new Array<bigint>(128).fill(0n);
  for (let i = 0; i < p; i++) {
    for (let k = 0; k < 128; k++) {
      C[k] ^= B[i][q - 1][k];
    }
  }

  const tag = H_prime(blockToBytes(C), T);

  // Format: $argon2id$v=19$m=65536,t=3,p=1$<salt_base64_nopad>$<tag_base64_nopad>
  const saltB64 = encodeBase64NoPad(salt);
  const tagB64 = encodeBase64NoPad(tag);

  return `$argon2id$v=19$m=${m},t=${t},p=${p}$${saltB64}$${tagB64}`;
}

export async function argon2Verify(password: string | Uint8Array, hashString: string): Promise<boolean> {
  const parts = hashString.split('$');
  if (parts.length !== 6 || parts[1] !== 'argon2id') {
    return false;
  }
  
  const params = parts[3].split(',');
  let memorySize = ARGON2_DEFAULT_MEMORY;
  let iterations = ARGON2_DEFAULT_ITERATIONS;
  let parallelism = ARGON2_DEFAULT_PARALLELISM;

  for (const p of params) {
    const [k, v] = p.split('=');
    if (k === 'm') memorySize = parseInt(v, 10);
    if (k === 't') iterations = parseInt(v, 10);
    if (k === 'p') parallelism = parseInt(v, 10);
  }

  const saltStr = parts[4];
  const saltBytes = decodeBase64NoPad(saltStr);

  const reHashed = await argon2Hash(password, saltBytes, memorySize, iterations, parallelism);
  return reHashed === hashString;
}
