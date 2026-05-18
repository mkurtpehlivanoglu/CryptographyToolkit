/**
 * Pure TypeScript bcrypt implementation for browser environments.
 * Based on the OpenBSD bcrypt algorithm (Provos & Mazières, 1999).
 *
 * All cryptographic primitives (Blowfish cipher, Expensive Key Schedule,
 * bcrypt hashing) are implemented from scratch — no external libraries.
 */

import { P_ORIG, S0_ORIG, S1_ORIG, S2_ORIG, S3_ORIG } from './constants';

/* ── Blowfish core ── */

function F(S: number[][], x: number): number {
  const a = (x >>> 24) & 0xff;
  const b = (x >>> 16) & 0xff;
  const c = (x >>> 8) & 0xff;
  const d = x & 0xff;
  let y = (S[0][a] + S[1][b]) | 0;
  y ^= S[2][c];
  y = (y + S[3][d]) | 0;
  return y;
}

function blowfishEncrypt(P: number[], S: number[][], lr: [number, number]): void {
  let l = lr[0];
  let r = lr[1];
  for (let i = 0; i < 16; i += 2) {
    l ^= P[i];
    r ^= F(S, l);
    r ^= P[i + 1];
    l ^= F(S, r);
  }
  lr[0] = r ^ P[17];
  lr[1] = l ^ P[16];
}

function streamToWord(data: Uint8Array, offp: { off: number }): number {
  let word = 0;
  for (let i = 0; i < 4; i++) {
    word = (word << 8) | data[offp.off];
    offp.off = (offp.off + 1) % data.length;
  }
  return word;
}

function expandKey(P: number[], S: number[][], key: Uint8Array, salt: Uint8Array): void {
  const offp = { off: 0 };
  for (let i = 0; i < 18; i++) {
    P[i] ^= streamToWord(key, offp);
  }

  const lr: [number, number] = [0, 0];
  const saltOff = { off: 0 };

  for (let i = 0; i < 18; i += 2) {
    lr[0] ^= streamToWord(salt, saltOff);
    lr[1] ^= streamToWord(salt, saltOff);
    blowfishEncrypt(P, S, lr);
    P[i] = lr[0];
    P[i + 1] = lr[1];
  }

  for (let s = 0; s < 4; s++) {
    for (let j = 0; j < 256; j += 2) {
      lr[0] ^= streamToWord(salt, saltOff);
      lr[1] ^= streamToWord(salt, saltOff);
      blowfishEncrypt(P, S, lr);
      S[s][j] = lr[0];
      S[s][j + 1] = lr[1];
    }
  }
}

/**
 * Expensive Key Schedule (EKS) — the core of bcrypt.
 * Applies the standard Blowfish key expansion with salt,
 * then iterates 2^cost times over key and salt expansions.
 */
function eksBlowfishSetup(cost: number, salt: Uint8Array, key: Uint8Array): { P: number[]; S: number[][] } {
  const P = P_ORIG.slice();
  const S = [S0_ORIG.slice(), S1_ORIG.slice(), S2_ORIG.slice(), S3_ORIG.slice()];

  expandKey(P, S, key, salt);

  const rounds = 1 << cost;
  const emptySalt = new Uint8Array(16);

  for (let i = 0; i < rounds; i++) {
    expandKey(P, S, key, emptySalt);
    expandKey(P, S, salt, emptySalt);
  }

  return { P, S };
}

/* ── bcrypt Base64 encoding (OpenBSD variant) ── */

const BCRYPT_CTEXT = [
  0x4f727068, 0x65616e42, 0x65686f6c, 0x64657253,
  0x63727944, 0x6f756274,
]; // "OrpheanBeholderScryDoubt" as 6 × 32-bit words

const BASE64_TABLE = './ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

function bcryptBase64Encode(data: Uint8Array, len: number): string {
  let out = '';
  let i = 0;
  while (i < len) {
    const c1 = data[i++] & 0xff;
    out += BASE64_TABLE[(c1 >> 2) & 0x3f];
    let c2 = (c1 & 0x03) << 4;
    if (i >= len) { out += BASE64_TABLE[c2 & 0x3f]; break; }
    const c2b = data[i++] & 0xff;
    c2 |= (c2b >> 4) & 0x0f;
    out += BASE64_TABLE[c2 & 0x3f];
    let c3 = (c2b & 0x0f) << 2;
    if (i >= len) { out += BASE64_TABLE[c3 & 0x3f]; break; }
    const c3b = data[i++] & 0xff;
    c3 |= (c3b >> 6) & 0x03;
    out += BASE64_TABLE[c3 & 0x3f];
    out += BASE64_TABLE[c3b & 0x3f];
  }
  return out;
}

function bcryptBase64Decode(encoded: string, maxBytes: number): Uint8Array {
  const result = new Uint8Array(maxBytes);
  let rIdx = 0;
  let i = 0;
  while (i < encoded.length && rIdx < maxBytes) {
    const c1 = BASE64_TABLE.indexOf(encoded[i++]);
    const c2 = i < encoded.length ? BASE64_TABLE.indexOf(encoded[i++]) : 0;
    const c3 = i < encoded.length ? BASE64_TABLE.indexOf(encoded[i++]) : 0;
    const c4 = i < encoded.length ? BASE64_TABLE.indexOf(encoded[i++]) : 0;
    if (rIdx < maxBytes) result[rIdx++] = ((c1 << 2) | (c2 >> 4)) & 0xff;
    if (rIdx < maxBytes) result[rIdx++] = ((c2 << 4) | (c3 >> 2)) & 0xff;
    if (rIdx < maxBytes) result[rIdx++] = ((c3 << 6) | c4) & 0xff;
  }
  return result;
}

/* ── Public API ── */

export const BCRYPT_DEFAULT_COST = 12;
export const BCRYPT_SALT_BYTES = 16;
export const BCRYPT_HASH_PREFIX = '$2b$';

/** Generate a cryptographically random 16-byte salt. */
export function generateSalt(): Uint8Array {
  const salt = new Uint8Array(BCRYPT_SALT_BYTES);
  crypto.getRandomValues(salt);
  return salt;
}

/**
 * Hash a password using the bcrypt algorithm.
 *
 * @param password  Plaintext password string
 * @param salt      16-byte random salt
 * @param cost      Work factor (4–31, default 12 → 2^12 = 4096 rounds)
 * @returns         bcrypt hash string in $2b$ format
 */
export function bcryptHash(password: string, salt: Uint8Array, cost: number = BCRYPT_DEFAULT_COST): string {
  if (cost < 4 || cost > 31) throw new Error('bcrypt cost must be between 4 and 31');
  if (salt.length !== BCRYPT_SALT_BYTES) throw new Error(`salt must be ${BCRYPT_SALT_BYTES} bytes`);

  // Password → UTF-8 bytes + null terminator, max 72 bytes (bcrypt limit)
  const encoder = new TextEncoder();
  const pwBytes = encoder.encode(password);
  const keyLen = Math.min(pwBytes.length + 1, 72);
  const key = new Uint8Array(keyLen);
  key.set(pwBytes.subarray(0, keyLen - 1));
  key[keyLen - 1] = 0;

  // Expensive key setup
  const { P, S } = eksBlowfishSetup(cost, salt, key);

  // Encrypt "OrpheanBeholderScryDoubt" 64 times
  const ctext = BCRYPT_CTEXT.slice();
  for (let i = 0; i < 64; i++) {
    for (let j = 0; j < 6; j += 2) {
      const lr: [number, number] = [ctext[j], ctext[j + 1]];
      blowfishEncrypt(P, S, lr);
      ctext[j] = lr[0];
      ctext[j + 1] = lr[1];
    }
  }

  // Serialize ctext to bytes (big-endian)
  const ctextBytes = new Uint8Array(24);
  for (let i = 0; i < 6; i++) {
    ctextBytes[i * 4]     = (ctext[i] >>> 24) & 0xff;
    ctextBytes[i * 4 + 1] = (ctext[i] >>> 16) & 0xff;
    ctextBytes[i * 4 + 2] = (ctext[i] >>> 8) & 0xff;
    ctextBytes[i * 4 + 3] =  ctext[i] & 0xff;
  }

  // Format: $2b$CC$<22-char salt><31-char hash>
  const costStr = cost.toString().padStart(2, '0');
  const saltStr = bcryptBase64Encode(salt, BCRYPT_SALT_BYTES);
  const hashStr = bcryptBase64Encode(ctextBytes, 23);

  return `${BCRYPT_HASH_PREFIX}${costStr}$${saltStr}${hashStr}`;
}

/**
 * Verify a password against a bcrypt hash string.
 *
 * @param password    Plaintext password to check
 * @param hashString  bcrypt hash in $2b$ format
 * @returns           true if password matches
 */
export function bcryptVerify(password: string, hashString: string): boolean {
  const parts = hashString.split('$');
  if (parts.length !== 4) return false;

  const cost = parseInt(parts[2], 10);
  if (isNaN(cost)) return false;

  const encoded = parts[3]; // 22-char salt + 31-char hash
  if (encoded.length !== 53) return false;

  const saltEncoded = encoded.substring(0, 22);
  const salt = bcryptBase64Decode(saltEncoded, BCRYPT_SALT_BYTES);

  const reHashed = bcryptHash(password, salt, cost);
  return reHashed === hashString;
}
