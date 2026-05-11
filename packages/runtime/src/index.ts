import type { BlockType, WorkflowGraph } from '../../core/src/index';
import {
  createPhotonBeetleEngine,
  PHOTON_BEETLE_AEAD_KEY_BYTES,
  PHOTON_BEETLE_AEAD_NONCE_BYTES,
  photonBeetleHash,
} from '../../crypto-photon/src/index';
import {
  createElephantEngine,
  ELEPHANT_AEAD_KEY_BYTES,
  ELEPHANT_AEAD_NONCE_BYTES,
  type ElephantVariant,
} from '../../crypto-elephant/src/index';
import {
  createTinyJambuEngine,
  getTinyJambuKeyBytes,
  TINYJAMBU_AEAD_NONCE_BYTES,
  type TinyJambuVariant,
} from '../../crypto-tinyjambu/src/index';
import {
  createRomulusEngine,
  ROMULUS_AEAD_KEY_BYTES,
  ROMULUS_AEAD_NONCE_BYTES,
  type RomulusVariant,
} from '../../crypto-romulus/src/index';
import {
  createSchwaemmEngine,
  esch256Hash,
  esch384Hash,
  getSchwaemmKeyBytes,
  getSchwaemmNonceBytes,
  type SchwaemmVariant,
} from '../../crypto-sparkle/src/index';
import {
  createGrainStreamEngine,
  GRAINS_V1_IV_BYTES,
  GRAINS_V1_KEY_BYTES,
} from '../../crypto-grain/src/index';
import {
  createMickey20Engine,
  MICKEY20_IV_BYTES_MAX,
  MICKEY20_IV_BYTES_MIN,
  MICKEY20_KEY_BYTES,
} from '../../crypto-mickey/src/index';
import {
  createTriviumEngine,
  TRIVIUM_KEY_BYTES,
  TRIVIUM_NONCE_BYTES,
} from '../../crypto-trivium/src/index';
import {
  createE0Engine,
  E0_KEY_BYTES,
  E0_NONCE_BYTES,
} from '../../crypto-e0/src/index';
import { a51Encrypt, A51_KEY_BYTES } from '../../crypto-a51/src/index';
import { whirlpoolHash } from '../../crypto-whirlpool/src/index';
import { tigerHashNative } from '../../crypto-tiger/src/index';
import { snefruHash } from '../../crypto-snefru/src/index';
import { computeHaval } from '../../haval/packages/crypto-haval/src/index';
import {
  murmurHash32, murmurHash64, murmurHash128,
  cityHash32, cityHash64, cityHash128,
  xxHash32, xxHash64, xxHash128,
} from '../../non_cryptographic/index';
import { bcryptHash, generateSalt } from '../../password-hashing/crypto-bcrypt/src/index';
import { runScryptHash } from '../../password-hashing/crypto-scrypt/src/index';
import { argon2Hash, generateArgon2Salt } from '../../password-hashing/crypto-argon2/src/index';

const encoder = new TextEncoder();

/** Stream ciphers: when Text Input is not wired or empty, XOR this many zero bytes (demo output). */
const STREAM_CIPHER_DEFAULT_PLAINTEXT_BYTES = 16;

/** Stream ciphers (Trivium, E0, …): logged keystream(hex) length in bytes. */
const STREAM_CIPHER_KEYSTREAM_LOG_BYTES = STREAM_CIPHER_DEFAULT_PLAINTEXT_BYTES;

type EngineKind =
  | { kind: 'photon' }
  | { kind: 'elephant'; variant: ElephantVariant }
  | { kind: 'tinyjambu'; variant: TinyJambuVariant }
  | { kind: 'romulus'; variant: RomulusVariant }
  | { kind: 'sparkle'; variant: SchwaemmVariant }
  | { kind: 'grain-stream' }
  | { kind: 'mickey-stream' }
  | { kind: 'trivium-stream' }
  | { kind: 'e0-stream' }
  | { kind: 'a51-stream' }
  | { kind: 'esch-only' }
  | { kind: 'whirlpool-only' }
  | { kind: 'tiger-only' }
  | { kind: 'snefru-only' }
  | { kind: 'haval-only' }
  | { kind: 'noncrypto-hash'; hashType: 'murmur-hash' | 'city-hash' | 'xx-hash' }
  | { kind: 'passhash'; hashType: 'bcrypt-hash' | 'scrypt-hash' | 'argon2-hash' };

const AEAD_ENCRYPT_BLOCK_TYPES: BlockType[] = [
  'photon-encrypt',
  'elephant160-encrypt',
  'elephant176-encrypt',
  'elephant200-encrypt',
  'tinyjambu128-encrypt',
  'tinyjambu192-encrypt',
  'tinyjambu256-encrypt',
  'romulus-n-encrypt',
  'romulus-t-encrypt',
  'romulus-m-encrypt',
  'schwaemm128128-encrypt',
  'schwaemm192192-encrypt',
  'schwaemm256128-encrypt',
  'schwaemm256256-encrypt',
];

function graphHasAeadEncrypt(graph: WorkflowGraph): boolean {
  return graph.blocks.some((block) => AEAD_ENCRYPT_BLOCK_TYPES.includes(block.type));
}

async function appendEschHashLogs(text: Uint8Array, logs: string[]): Promise<void> {
  const esch256 = await esch256Hash(text);
  logs.push(`esch256_hash(hex): ${toHex(esch256)}`);
  const esch384 = await esch384Hash(text);
  logs.push(`esch384_hash(hex): ${toHex(esch384)}`);
}

async function executeEschOnlyWorkflow(graph: WorkflowGraph, logs: string[]): Promise<string[]> {
  const eschBlockId = graph.blocks.find((block) => block.type === 'esch-hash')?.id ?? null;
  const paddingEsch = hasConnectedPaddingBlock(graph, eschBlockId);
  if (paddingEsch) {
    logs.push('padding block: active (ESCH)');
  }
  const textRaw = parseDataInput(findValue(graph, 'text-input', ''));
  const text = paddingEsch ? padToBlockSize(textRaw, 16, 'text', logs) : textRaw;
  if (paddingEsch) {
    logs.push(`text(padded/effective): ${toHex(text)}`);
  }
  logs.push('algorithm: esch256v2+esch384v2');
  logs.push('engine mode: esch-wasm');
  await appendEschHashLogs(text, logs);
  return logs;
}

async function executeWhirlpoolOnlyWorkflow(graph: WorkflowGraph, logs: string[]): Promise<string[]> {
  const wpBlockId = graph.blocks.find((block) => block.type === 'whirlpool-hash')?.id ?? null;
  const paddingWp = hasConnectedPaddingBlock(graph, wpBlockId);
  if (paddingWp) {
    logs.push('padding block: active (Whirlpool)');
  }
  const textRaw = parseDataInput(findValue(graph, 'text-input', ''));
  const text = paddingWp ? padToBlockSize(textRaw, 64, 'text', logs) : textRaw;
  if (paddingWp) {
    logs.push(`text(padded/effective): ${toHex(text)}`);
  }
  logs.push('algorithm: whirlpool');
  logs.push('engine mode: pure-ts (stub)');
  
  const hash = await whirlpoolHash(text);
  logs.push(`whirlpool_hash(hex): ${toHex(hash)}`);
  
  return logs;
}

async function executeTigerOnlyWorkflow(graph: WorkflowGraph, logs: string[]): Promise<string[]> {
  const tigerBlockId = graph.blocks.find((block) => block.type === 'tiger-hash')?.id ?? null;
  const paddingTiger = hasConnectedPaddingBlock(graph, tigerBlockId);
  if (paddingTiger) {
    logs.push('padding block: active (Tiger)');
  }
  const textRaw = parseDataInput(findValue(graph, 'text-input', ''));
  const text = paddingTiger ? padToBlockSize(textRaw, 64, 'text', logs) : textRaw;
  if (paddingTiger) {
    logs.push(`text(padded/effective): ${toHex(text)}`);
  }
  const block = graph.blocks.find((b) => b.type === 'tiger-hash');
  const cfg = (block?.data as Record<string, unknown> | undefined);
  const tigerCfg = cfg?.['tiger'] as { bits: string } | undefined;
  const bits = tigerCfg?.bits ?? '192';

  logs.push(`algorithm: tiger-${bits}`);
  logs.push('engine mode: pure-ts (tigerHashNative)');
  const hash = await tigerHashNative(text);
  
  if (bits === '192') {
    logs.push(`tiger_192(hex): ${toHex(hash)}`);
  } else if (bits === '160') {
    logs.push(`tiger_160(hex): ${toHex(hash.subarray(0, 20))}`);
  } else if (bits === '128') {
    logs.push(`tiger_128(hex): ${toHex(hash.subarray(0, 16))}`);
  }
  
  return logs;
}

async function executeSnefruOnlyWorkflow(graph: WorkflowGraph, logs: string[]): Promise<string[]> {
  const snefruBlockId = graph.blocks.find((block) => block.type === 'snefru-hash')?.id ?? null;
  const paddingSnefru = hasConnectedPaddingBlock(graph, snefruBlockId);
  if (paddingSnefru) {
    logs.push('padding block: active (Snefru)');
  }
  const textRaw = parseDataInput(findValue(graph, 'text-input', ''));
  const text = paddingSnefru ? padToBlockSize(textRaw, 48, 'text', logs) : textRaw;
  if (paddingSnefru) {
    logs.push(`text(padded/effective): ${toHex(text)}`);
  }
  logs.push('algorithm: snefru-128 (8-pass)');
  logs.push('engine mode: pure-ts (ported from snefru.c)');
  
  const hash = await snefruHash(text);
  logs.push(`snefru_hash(hex): ${toHex(hash)}`);
  
  return logs;
}

async function executeHavalOnlyWorkflow(graph: WorkflowGraph, logs: string[]): Promise<string[]> {
  const havalBlock = graph.blocks.find((block) => block.type === 'haval-hash');
  const value = havalBlock?.data?.['value'] as string || '5-256';
  const [passesStr, bitsStr] = value.split('-');
  const passes = parseInt(passesStr, 10) || 5;
  const bits = parseInt(bitsStr, 10) || 256;

  const textRaw = findValue(graph, 'text-input', '');
  
  logs.push(`algorithm: haval-${bits} (${passes} passes)`);
  logs.push('engine mode: wasm (crypto-haval)');
  
  try {
    const hash = await computeHaval(textRaw, passes, bits);
    logs.push(`haval_hash(hex): ${hash}`);
  } catch (error) {
    logs.push(`error executing haval: ${error}`);
  }
  
  return logs;
}

async function executeNonCryptoHashWorkflow(
  graph: WorkflowGraph,
  hashType: 'murmur-hash' | 'city-hash' | 'xx-hash',
  logs: string[],
): Promise<string[]> {
  // Read text input
  const textRaw = parseDataInput(findValue(graph, 'text-input', ''));

  // Read noncrypto config from block data (algo, bits, seed)
  const block = graph.blocks.find((b) => b.type === hashType);
  const cfg = (block?.data as Record<string, unknown> | undefined);
  const noncrypto = cfg?.['noncrypto'] as { algo: string; bits: string; seed: string } | undefined;

  const algo = noncrypto?.algo ?? (hashType === 'murmur-hash' ? 'murmur' : hashType === 'city-hash' ? 'city' : 'xx');
  const bits = noncrypto?.bits ?? '32';
  const seedStr = noncrypto?.seed ?? '0';
  const seed = Math.max(0, parseInt(seedStr, 10) || 0);

  logs.push(`algorithm: ${algo}Hash-${bits}`);
  logs.push(`seed: ${seed}`);
  logs.push(`input: "${new TextDecoder().decode(textRaw)}"`);

  let result: Uint8Array;

  if (algo === 'murmur') {
    if (bits === '32') result = murmurHash32(textRaw, seed);
    else if (bits === '64') result = murmurHash64(textRaw, seed);
    else result = murmurHash128(textRaw, seed);
  } else if (algo === 'city') {
    if (bits === '32') result = cityHash32(textRaw);
    else if (bits === '64') result = cityHash64(textRaw);
    else result = cityHash128(textRaw);
  } else {
    // xx
    if (bits === '32') result = xxHash32(textRaw, seed);
    else if (bits === '64') result = xxHash64(textRaw, seed);
    else result = xxHash128(textRaw, seed);
  }

  logs.push(`${algo}_hash_${bits}(hex): ${toHex(result)}`);
  return logs;
}

async function executePasswordHashWorkflow(
  graph: WorkflowGraph,
  hashType: 'bcrypt-hash' | 'scrypt-hash' | 'argon2-hash',
  logs: string[],
): Promise<string[]> {
  const textRaw = parseDataInput(findValue(graph, 'text-input', ''));
  const password = new TextDecoder().decode(textRaw);

  const block = graph.blocks.find((b) => b.type === hashType);
  const cfg = (block?.data as Record<string, unknown> | undefined);
  const passhash = cfg?.['passhash'] as { cost: string; N: string; r: string; p: string; memory: string; iterations: string; parallelism: string } | undefined;

  const cost = parseInt(passhash?.cost ?? '12', 10);
  const N = parseInt(passhash?.N ?? '16384', 10);
  const r = parseInt(passhash?.r ?? '8', 10);
  const p = parseInt(passhash?.p ?? '1', 10);
  const memory = parseInt(passhash?.memory ?? '65536', 10);
  const iterations = parseInt(passhash?.iterations ?? '3', 10);
  const parallelism = parseInt(passhash?.parallelism ?? '1', 10);

  logs.push(`algorithm: ${hashType}`);
  logs.push(`input password: "${password}"`);

  let result: string;

  if (hashType === 'bcrypt-hash') {
    logs.push(`cost: ${cost}`);
    const salt = generateSalt();
    logs.push(`generated salt (hex): ${toHex(salt)}`);
    result = bcryptHash(password, salt, cost);
  } else if (hashType === 'scrypt-hash') {
    logs.push(`N: ${N}, r: ${r}, p: ${p}`);
    const salt = 'scrypt-salt';
    logs.push(`salt: "${salt}"`);
    result = await runScryptHash(password, salt, N, r, p, 64);
  } else {
    logs.push(`memory: ${memory} KB, iterations: ${iterations}, parallelism: ${parallelism}`);
    const salt = generateArgon2Salt();
    logs.push(`generated salt (hex): ${toHex(salt)}`);
    result = await argon2Hash(password, salt, memory, iterations, parallelism);
  }

  logs.push(`hash_result: ${result}`);
  return logs;
}

function parseMickeyIvInput(
  value: string,
  fallback: string,
  paddingEnabled: boolean,
  logs: string[],
): Uint8Array {
  const minB = MICKEY20_IV_BYTES_MIN;
  const maxB = MICKEY20_IV_BYTES_MAX;
  const raw = value.trim() === '' ? fallback : value;
  const hex = normalizeHex(raw);
  const bytes = isHexString(hex) ? hexToBytes(hex) : encoder.encode(raw);

  if (bytes.length > maxB) {
    throw new Error(`iv cannot be larger than ${maxB} bytes`);
  }

  if (!paddingEnabled) {
    if (bytes.length < minB) {
      throw new Error(`iv must be between ${minB} and ${maxB} bytes (got ${bytes.length})`);
    }
    return bytes;
  }

  if (bytes.length === maxB) {
    logs.push(`padding skipped for iv: already ${maxB} bytes`);
    return bytes;
  }
  const padded = new Uint8Array(maxB);
  padded.set(bytes);
  logs.push(`padding applied to iv: ${bytes.length} -> ${maxB} bytes`);
  return padded;
}

async function executeMickeyStreamWorkflow(graph: WorkflowGraph, logs: string[]): Promise<string[]> {
  const hasEschHashBlock = graph.blocks.some((block) => block.type === 'esch-hash');
  const mickeyBlockId = graph.blocks.find((block) => block.type === 'mickey20-stream')?.id ?? null;
  const paddingMickey = hasConnectedPaddingBlock(graph, mickeyBlockId);
  if (paddingMickey) {
    logs.push('padding block: active (Mickey 2.0)');
  }

  let textRaw = parseDataInput(findValue(graph, 'text-input', ''));
  const textLinkedToMickey =
    mickeyBlockId !== null &&
    isBlockTypeConnectedToBlock(graph, 'text-input', mickeyBlockId);
  if (!textLinkedToMickey || textRaw.length === 0) {
    textRaw = new Uint8Array(STREAM_CIPHER_DEFAULT_PLAINTEXT_BYTES);
    logs.push(
      `note: text not linked to Mickey 2.0 or empty — using ${STREAM_CIPHER_DEFAULT_PLAINTEXT_BYTES} zero bytes as plaintext (ciphertext(hex) equals keystream for those bytes).`,
    );
  }
  const text = paddingMickey ? padToBlockSize(textRaw, 16, 'text', logs) : textRaw;
  if (paddingMickey) {
    logs.push(`text(padded/effective): ${toHex(text)}`);
  }

  const engineResult = await createMickey20Engine();
  const { engine, mode } = engineResult;
  logs.push(`engine mode: ${mode}`);
  logs.push('algorithm: mickey20');
  if ('reason' in engineResult && engineResult.reason) {
    logs.push(`engine note: ${engineResult.reason}`);
  }

  const keyFallback = '0123456789';
  const ivFallback = '0123456789';

  const key = parseFixedLengthInput(
    findValue(graph, 'key-input', keyFallback),
    MICKEY20_KEY_BYTES,
    'key',
    paddingMickey,
    logs,
  );
  const iv = parseMickeyIvInput(findValue(graph, 'iv-input', ivFallback), ivFallback, paddingMickey, logs);
  if (paddingMickey) {
    logs.push(`key(padded/effective): ${toHex(key)}`);
    logs.push(`iv(padded/effective): ${toHex(iv)}`);
  }

  const ciphertext = await engine.streamXor({ plaintext: text, key, iv });
  logs.push(`ciphertext(hex): ${toHex(ciphertext)}`);
  logs.push('tag(hex): (none — stream cipher, no authentication)');

  if (hasEschHashBlock) {
    await appendEschHashLogs(text, logs);
  }

  return logs;
}

async function executeGrainStreamWorkflow(graph: WorkflowGraph, logs: string[]): Promise<string[]> {
  const hasEschHashBlock = graph.blocks.some((block) => block.type === 'esch-hash');
  const grainBlockId = graph.blocks.find((block) => block.type === 'grain-stream')?.id ?? null;
  const paddingGrain = hasConnectedPaddingBlock(graph, grainBlockId);
  if (paddingGrain) {
    logs.push('padding block: active (Grain v1)');
  }

  let textRaw = parseDataInput(findValue(graph, 'text-input', ''));
  const textLinkedToGrain =
    grainBlockId !== null && isBlockTypeConnectedToBlock(graph, 'text-input', grainBlockId);
  if (!textLinkedToGrain || textRaw.length === 0) {
    textRaw = new Uint8Array(STREAM_CIPHER_DEFAULT_PLAINTEXT_BYTES);
    logs.push(
      `note: text not linked to Grain or empty — using ${STREAM_CIPHER_DEFAULT_PLAINTEXT_BYTES} zero bytes as plaintext (ciphertext(hex) equals keystream for those bytes).`,
    );
  }
  const text = paddingGrain ? padToBlockSize(textRaw, 16, 'text', logs) : textRaw;
  if (paddingGrain) {
    logs.push(`text(padded/effective): ${toHex(text)}`);
  }

  const engineResult = await createGrainStreamEngine();
  const { engine, mode } = engineResult;
  logs.push(`engine mode: ${mode}`);
  logs.push('algorithm: grain-v1-stream');
  if ('reason' in engineResult && engineResult.reason) {
    logs.push(`engine note: ${engineResult.reason}`);
  }

  const keyFallback = '0123456789';
  const ivFallback = '01234567';

  const key = parseFixedLengthInput(
    findValue(graph, 'key-input', keyFallback),
    GRAINS_V1_KEY_BYTES,
    'key',
    paddingGrain,
    logs,
  );
  const iv = parseFixedLengthInput(
    findValue(graph, 'iv-input', ivFallback),
    GRAINS_V1_IV_BYTES,
    'iv',
    paddingGrain,
    logs,
  );
  if (paddingGrain) {
    logs.push(`key(padded/effective): ${toHex(key)}`);
    logs.push(`iv(padded/effective): ${toHex(iv)}`);
  }

  const ciphertext = await engine.streamXor({ plaintext: text, key, iv });
  logs.push(`ciphertext(hex): ${toHex(ciphertext)}`);
  logs.push('tag(hex): (none — stream cipher, no authentication)');

  if (hasEschHashBlock) {
    await appendEschHashLogs(text, logs);
  }

  return logs;
}

async function executeTriviumStreamWorkflow(graph: WorkflowGraph, logs: string[]): Promise<string[]> {
  const hasEschHashBlock = graph.blocks.some((block) => block.type === 'esch-hash');
  const triviumBlockId = graph.blocks.find((block) => block.type === 'trivium-stream')?.id ?? null;
  const paddingTrivium = hasConnectedPaddingBlock(graph, triviumBlockId);
  if (paddingTrivium) {
    logs.push('padding block: active (Trivium)');
  }

  const textRaw = parseDataInput(findValue(graph, 'text-input', ''));
  const textLinkedToTrivium =
    triviumBlockId !== null && isBlockTypeConnectedToBlock(graph, 'text-input', triviumBlockId);
  const triviumDualOutput = textLinkedToTrivium && textRaw.length > 0;

  let text: Uint8Array;
  if (!triviumDualOutput) {
    text = new Uint8Array(STREAM_CIPHER_DEFAULT_PLAINTEXT_BYTES);
    logs.push(
      `note: text not connected or empty — keystream only (${STREAM_CIPHER_DEFAULT_PLAINTEXT_BYTES} bytes, zero plaintext internally).`,
    );
  } else {
    text = textRaw;
  }
  text = paddingTrivium ? padToBlockSize(text, 16, 'text', logs) : text;
  if (paddingTrivium) {
    logs.push(`text(padded/effective): ${toHex(text)}`);
  }

  const msgLen = text.length;
  const enginePlainLen = Math.max(msgLen, STREAM_CIPHER_KEYSTREAM_LOG_BYTES);
  const plainForEngine = new Uint8Array(enginePlainLen);
  plainForEngine.set(text, 0);

  const engineResult = await createTriviumEngine();
  const { engine, mode } = engineResult;
  logs.push(`engine mode: ${mode}`);
  logs.push('algorithm: trivium-stream');
  if ('reason' in engineResult && engineResult.reason) {
    logs.push(`engine note: ${engineResult.reason}`);
  }

  const keyFallback = '0123456789';
  const ivFallback = '0123456789';

  const key = parseFixedLengthInput(
    findValue(graph, 'key-input', keyFallback),
    TRIVIUM_KEY_BYTES,
    'key',
    paddingTrivium,
    logs,
  );
  const iv = parseFixedLengthInput(
    findValue(graph, 'iv-input', ivFallback),
    TRIVIUM_NONCE_BYTES,
    'iv',
    paddingTrivium,
    logs,
  );
  if (paddingTrivium) {
    logs.push(`key(padded/effective): ${toHex(key)}`);
    logs.push(`iv(padded/effective): ${toHex(iv)}`);
  }

  const emptyAd = new Uint8Array(0);
  const encrypted = await engine.aeadEncrypt({
    plaintext: plainForEngine,
    associatedData: emptyAd,
    key,
    nonce: iv,
  });

  const keystreamLog = new Uint8Array(STREAM_CIPHER_KEYSTREAM_LOG_BYTES);
  for (let i = 0; i < STREAM_CIPHER_KEYSTREAM_LOG_BYTES; i++) {
    keystreamLog[i] = plainForEngine[i] ^ encrypted.ciphertext[i];
  }

  if (triviumDualOutput) {
    const messageCt = encrypted.ciphertext.subarray(0, msgLen);
    logs.push(`ciphertext(hex): ${toHex(messageCt)}`);
    logs.push(`keystream(hex): ${toHex(keystreamLog)}`);
  } else {
    logs.push(`keystream(hex): ${toHex(keystreamLog)}`);
  }
  logs.push('tag(hex): (none — stream cipher, no authentication)');

  if (hasEschHashBlock) {
    await appendEschHashLogs(text, logs);
  }

  return logs;
}

async function executeE0StreamWorkflow(graph: WorkflowGraph, logs: string[]): Promise<string[]> {
  const hasEschHashBlock = graph.blocks.some((block) => block.type === 'esch-hash');
  const e0BlockId = graph.blocks.find((block) => block.type === 'e0-stream')?.id ?? null;
  const paddingE0 = hasConnectedPaddingBlock(graph, e0BlockId);
  if (paddingE0) {
    logs.push('padding block: active (E0 Bluetooth)');
  }

  const textRaw = parseDataInput(findValue(graph, 'text-input', ''));
  const textLinkedToE0 =
    e0BlockId !== null && isBlockTypeConnectedToBlock(graph, 'text-input', e0BlockId);
  const e0DualOutput = textLinkedToE0 && textRaw.length > 0;

  let text: Uint8Array;
  if (!e0DualOutput) {
    text = new Uint8Array(STREAM_CIPHER_DEFAULT_PLAINTEXT_BYTES);
    logs.push(
      `note: text not connected or empty — keystream only (${STREAM_CIPHER_DEFAULT_PLAINTEXT_BYTES} bytes, zero plaintext internally).`,
    );
  } else {
    text = textRaw;
  }
  text = paddingE0 ? padToBlockSize(text, 16, 'text', logs) : text;
  if (paddingE0) {
    logs.push(`text(padded/effective): ${toHex(text)}`);
  }

  const msgLen = text.length;
  const enginePlainLen = Math.max(msgLen, STREAM_CIPHER_KEYSTREAM_LOG_BYTES);
  const plainForEngine = new Uint8Array(enginePlainLen);
  plainForEngine.set(text, 0);

  const engineResult = await createE0Engine();
  const { engine, mode } = engineResult;
  logs.push(`engine mode: ${mode}`);
  logs.push('algorithm: e0-bluetooth-stream');

  const keyFallback = '0123456789abcdef';
  const ivFallback = '0123456789';

  const key = parseFixedLengthInput(
    findValue(graph, 'key-input', keyFallback),
    E0_KEY_BYTES,
    'key (K_c)',
    paddingE0,
    logs,
  );
  const nonce = parseFixedLengthInput(
    findValue(graph, 'iv-input', ivFallback),
    E0_NONCE_BYTES,
    'iv (BD_ADDR+CLK)',
    paddingE0,
    logs,
  );
  if (paddingE0) {
    logs.push(`key(padded/effective): ${toHex(key)}`);
    logs.push(`iv(padded/effective): ${toHex(nonce)}`);
  }

  logs.push(`[INPUT] K_c / RAND (hex): ${toHex(key)}`);
  logs.push(`[INPUT] BD_ADDR (hex): ${toHex(nonce.subarray(0, 6))}`);
  logs.push(`[INPUT] Master CLK (hex): ${toHex(nonce.subarray(6, 10))}`);
  logs.push(`[INPUT] plaintext (effective, hex): ${toHex(text)}`);

  const out = await engine.streamEncrypt({ plaintext: plainForEngine, key, nonce });

  const keystreamLog = new Uint8Array(STREAM_CIPHER_KEYSTREAM_LOG_BYTES);
  for (let i = 0; i < STREAM_CIPHER_KEYSTREAM_LOG_BYTES; i++) {
    keystreamLog[i] = plainForEngine[i] ^ out.ciphertext[i];
  }

  if (e0DualOutput) {
    const messageCt = out.ciphertext.subarray(0, msgLen);
    logs.push(`ciphertext(hex): ${toHex(messageCt)}`);
    logs.push(`keystream(hex): ${toHex(keystreamLog)}`);
  } else {
    logs.push(`keystream(hex): ${toHex(keystreamLog)}`);
  }
  logs.push('tag(hex): (none — stream cipher, no authentication)');

  if (hasEschHashBlock) {
    await appendEschHashLogs(text, logs);
  }

  return logs;
}

async function executeA51StreamWorkflow(graph: WorkflowGraph, logs: string[]): Promise<string[]> {
  const hasEschHashBlock = graph.blocks.some((block) => block.type === 'esch-hash');
  const a51BlockId = graph.blocks.find((block) => block.type === 'a51-stream')?.id ?? null;
  const paddingA51 = hasConnectedPaddingBlock(graph, a51BlockId);
  if (paddingA51) {
    logs.push('padding block: active (A5/1)');
  }

  const textRaw = parseDataInput(findValue(graph, 'text-input', ''));
  const textLinkedToA51 =
    a51BlockId !== null && isBlockTypeConnectedToBlock(graph, 'text-input', a51BlockId);
  const a51DualOutput = textLinkedToA51 && textRaw.length > 0;

  let text: Uint8Array;
  if (!a51DualOutput) {
    text = new Uint8Array(STREAM_CIPHER_DEFAULT_PLAINTEXT_BYTES);
    logs.push(
      `note: text not connected or empty — keystream only (${STREAM_CIPHER_DEFAULT_PLAINTEXT_BYTES} bytes, zero plaintext internally).`,
    );
  } else {
    text = textRaw;
  }
  text = paddingA51 ? padToBlockSize(text, 16, 'text', logs) : text;
  if (paddingA51) {
    logs.push(`text(padded/effective): ${toHex(text)}`);
  }

  const msgLen = text.length;
  const enginePlainLen = Math.max(msgLen, STREAM_CIPHER_KEYSTREAM_LOG_BYTES);
  const plainForEngine = new Uint8Array(enginePlainLen);
  plainForEngine.set(text, 0);

  logs.push('engine mode: typescript');
  logs.push('algorithm: a5/1-stream');

  const keyFallback = '12345678';
  const key = parseFixedLengthInput(
    findValue(graph, 'key-input', keyFallback),
    A51_KEY_BYTES,
    'key',
    paddingA51,
    logs,
  );
  const frameNumber = parseFrameNumber(findValue(graph, 'nonce-input', '0')) & 0x3fffff;
  if (paddingA51) {
    logs.push(`key(padded/effective): ${toHex(key)}`);
  }

  logs.push(`[INPUT] key (hex): ${toHex(key)}`);
  logs.push(`[INPUT] frame_number (22-bit GSM): ${frameNumber}`);
  logs.push(`[INPUT] plaintext (effective, hex): ${toHex(text)}`);

  const result = a51Encrypt({ plaintext: plainForEngine, key, frameNumber });

  const keystreamLog = new Uint8Array(STREAM_CIPHER_KEYSTREAM_LOG_BYTES);
  for (let i = 0; i < STREAM_CIPHER_KEYSTREAM_LOG_BYTES; i++) {
    keystreamLog[i] = plainForEngine[i] ^ result.ciphertext[i];
  }

  if (a51DualOutput) {
    const messageCt = result.ciphertext.subarray(0, msgLen);
    logs.push(`ciphertext(hex): ${toHex(messageCt)}`);
    logs.push(`keystream(hex): ${toHex(keystreamLog)}`);
  } else {
    logs.push(`keystream(hex): ${toHex(keystreamLog)}`);
  }
  logs.push('tag(hex): (none — stream cipher, no authentication)');

  logs.push('--- GSM 228-bit keystream ---');
  const fullKs = a51Encrypt({ plaintext: new Uint8Array(29), key, frameNumber }).keystream;
  const bits: number[] = [];
  for (let b = 0; b < 29; b++) {
    for (let j = 0; j < 8; j++) {
      bits.push((fullKs[b] >>> j) & 1);
    }
  }
  const packMsb = (start: number, count: number): string => {
    const bytes = new Uint8Array(Math.ceil(count / 8));
    for (let i = 0; i < count; i++) {
      bytes[Math.floor(i / 8)] |= bits[start + i] << (7 - (i % 8));
    }
    return toHex(bytes);
  };
  logs.push(`A->B (downlink): ${packMsb(0, 114).toUpperCase()}`);
  logs.push(`B->A (uplink):   ${packMsb(114, 114).toUpperCase()}`);

  if (hasEschHashBlock) {
    await appendEschHashLogs(text, logs);
  }

  return logs;
}

export async function executeWorkflow(graph: WorkflowGraph): Promise<string[]> {
  const logs: string[] = [];
  const engineKind = detectEngineKind(graph);
  const hasEschHashBlock = graph.blocks.some((block) => block.type === 'esch-hash');

  if (engineKind.kind === 'tiger-only') {
    return executeTigerOnlyWorkflow(graph, logs);
  }

  if (engineKind.kind === 'snefru-only') {
    return executeSnefruOnlyWorkflow(graph, logs);
  }

  if (engineKind.kind === 'haval-only') {
    return executeHavalOnlyWorkflow(graph, logs);
  }

  if (engineKind.kind === 'noncrypto-hash') {
    return executeNonCryptoHashWorkflow(graph, engineKind.hashType, logs);
  }

  if (engineKind.kind === 'passhash') {
    return executePasswordHashWorkflow(graph, engineKind.hashType, logs);
  }

  if (engineKind.kind === 'whirlpool-only') {
    return executeWhirlpoolOnlyWorkflow(graph, logs);
  }

  if (engineKind.kind === 'esch-only') {
    return executeEschOnlyWorkflow(graph, logs);
  }

  if (engineKind.kind === 'grain-stream') {
    return executeGrainStreamWorkflow(graph, logs);
  }

  if (engineKind.kind === 'mickey-stream') {
    return executeMickeyStreamWorkflow(graph, logs);
  }

  if (engineKind.kind === 'trivium-stream') {
    return executeTriviumStreamWorkflow(graph, logs);
  }

  if (engineKind.kind === 'e0-stream') {
    return executeE0StreamWorkflow(graph, logs);
  }

  if (engineKind.kind === 'a51-stream') {
    return executeA51StreamWorkflow(graph, logs);
  }

  const useElephant = engineKind.kind === 'elephant';
  const useTinyJambu = engineKind.kind === 'tinyjambu';
  const useRomulus = engineKind.kind === 'romulus';
  const useSparkle = engineKind.kind === 'sparkle';
  const algorithm =
    engineKind.kind === 'elephant'
      ? engineKind.variant
      : engineKind.kind === 'tinyjambu'
        ? engineKind.variant
        : engineKind.kind === 'romulus'
          ? engineKind.variant
          : engineKind.kind === 'sparkle'
            ? engineKind.variant
            : 'photon-beetle';
  const activeEncryptBlockId = detectActiveEncryptBlockId(graph, engineKind);

  const engineResult =
    engineKind.kind === 'elephant'
      ? await createElephantEngine(engineKind.variant)
      : engineKind.kind === 'tinyjambu'
        ? await createTinyJambuEngine(engineKind.variant)
        : engineKind.kind === 'romulus'
          ? await createRomulusEngine(engineKind.variant)
          : engineKind.kind === 'sparkle'
            ? await createSchwaemmEngine(engineKind.variant)
            : await createPhotonBeetleEngine();

  const { engine, mode } = engineResult;
  logs.push(`engine mode: ${mode}`);
  logs.push(`algorithm: ${algorithm}`);
  if ('reason' in engineResult && engineResult.reason) {
    logs.push(`engine note: ${engineResult.reason}`);
  }

  const paddingEnabled = hasConnectedPaddingBlock(graph, activeEncryptBlockId);
  if (paddingEnabled) {
    logs.push('padding block: active');
  }
  const textRaw = parseDataInput(findValue(graph, 'text-input', ''));
  const adRaw = parseDataInput(findValue(graph, 'ad-input', ''));
  const text = paddingEnabled ? padToBlockSize(textRaw, 16, 'text', logs) : textRaw;
  const ad = paddingEnabled ? padToBlockSize(adRaw, 16, 'ad', logs) : adRaw;

  const keyBytes = useElephant
    ? ELEPHANT_AEAD_KEY_BYTES
    : useTinyJambu
      ? getTinyJambuKeyBytes(engineKind.variant)
      : useRomulus
        ? ROMULUS_AEAD_KEY_BYTES
        : useSparkle
          ? getSchwaemmKeyBytes(engineKind.variant)
          : PHOTON_BEETLE_AEAD_KEY_BYTES;

  const nonceBytes = useElephant
    ? ELEPHANT_AEAD_NONCE_BYTES
    : useTinyJambu
      ? TINYJAMBU_AEAD_NONCE_BYTES
      : useRomulus
        ? ROMULUS_AEAD_NONCE_BYTES
        : useSparkle
          ? getSchwaemmNonceBytes(engineKind.variant)
          : PHOTON_BEETLE_AEAD_NONCE_BYTES;

  const keyFallback =
    engineKind.kind === 'tinyjambu'
      ? defaultTinyJambuKeyAscii(engineKind.variant)
      : engineKind.kind === 'sparkle'
        ? defaultSchwaemmKeyAscii(engineKind.variant)
        : '1234567890123456';

  const nonceFallback =
    useElephant || useTinyJambu
      ? '123456789012'
      : engineKind.kind === 'sparkle'
        ? defaultSchwaemmNonceAscii(engineKind.variant)
        : '6543210987654321';

  const key = parseFixedLengthInput(
    findValue(graph, 'key-input', keyFallback),
    keyBytes,
    'key',
    paddingEnabled,
    logs,
  );
  const nonce = parseFixedLengthInput(
    findValue(graph, 'nonce-input', nonceFallback),
    nonceBytes,
    'nonce',
    paddingEnabled,
    logs,
  );
  if (paddingEnabled) {
    logs.push(`key(padded/effective): ${toHex(key)}`);
    logs.push(`nonce(padded/effective): ${toHex(nonce)}`);
    logs.push(`text(padded/effective): ${toHex(text)}`);
    logs.push(`ad(padded/effective): ${toHex(ad)}`);
  }

  const encrypted = await engine.aeadEncrypt({
    plaintext: text,
    associatedData: ad,
    key,
    nonce,
  });
  logs.push(`ciphertext(hex): ${toHex(encrypted.ciphertext)}`);
  logs.push(`tag(hex): ${toHex(encrypted.tag)}`);

  if (engineKind.kind === 'photon') {
    const digest = await photonBeetleHash(text);
    logs.push(`hash(hex): ${toHex(digest)}`);
  }

  if (hasEschHashBlock) {
    await appendEschHashLogs(text, logs);
  }

  return logs;
}

function defaultTinyJambuKeyAscii(variant: TinyJambuVariant): string {
  switch (variant) {
    case 'tinyjambu128v2':
      return '1234567890123456';
    case 'tinyjambu192v2':
      return '123456789012345678901234';
    case 'tinyjambu256v2':
      return '12345678901234567890123456789012';
    default: {
      const _x: never = variant;
      return _x;
    }
  }
}

function defaultSchwaemmKeyAscii(variant: SchwaemmVariant): string {
  switch (variant) {
    case 'schwaemm128128v2':
    case 'schwaemm256128v2':
      return '1234567890123456';
    case 'schwaemm192192v2':
      return '123456789012345678901234';
    case 'schwaemm256256v2':
      return '12345678901234567890123456789012';
    default: {
      const _x: never = variant;
      return _x;
    }
  }
}

function defaultSchwaemmNonceAscii(variant: SchwaemmVariant): string {
  switch (variant) {
    case 'schwaemm128128v2':
      return '1234567890123456';
    case 'schwaemm192192v2':
      return '123456789012345678901234';
    case 'schwaemm256128v2':
    case 'schwaemm256256v2':
      return '12345678901234567890123456789012';
    default: {
      const _x: never = variant;
      return _x;
    }
  }
}

function findValue(graph: WorkflowGraph, type: string, fallback: string): string {
  const block = graph.blocks.find((item) => item.type === type);
  if (!block) {
    return fallback;
  }
  return (block.data?.['value'] as string | undefined) ?? '';
}

function tinyJambuEncryptBlockType(variant: TinyJambuVariant): BlockType {
  switch (variant) {
    case 'tinyjambu128v2':
      return 'tinyjambu128-encrypt';
    case 'tinyjambu192v2':
      return 'tinyjambu192-encrypt';
    case 'tinyjambu256v2':
      return 'tinyjambu256-encrypt';
    default: {
      const _x: never = variant;
      return _x;
    }
  }
}

function romulusEncryptBlockType(variant: RomulusVariant): BlockType {
  switch (variant) {
    case 'romulusn':
      return 'romulus-n-encrypt';
    case 'romulust':
      return 'romulus-t-encrypt';
    case 'romulusm':
      return 'romulus-m-encrypt';
    default: {
      const _x: never = variant;
      return _x;
    }
  }
}

function schwaemmEncryptBlockType(variant: SchwaemmVariant): BlockType {
  switch (variant) {
    case 'schwaemm128128v2':
      return 'schwaemm128128-encrypt';
    case 'schwaemm192192v2':
      return 'schwaemm192192-encrypt';
    case 'schwaemm256128v2':
      return 'schwaemm256128-encrypt';
    case 'schwaemm256256v2':
      return 'schwaemm256256-encrypt';
    default: {
      const _x: never = variant;
      return _x;
    }
  }
}

function detectEngineKind(graph: WorkflowGraph): EngineKind {
  if (graph.blocks.some((block) => block.type === 'tiger-hash')) {
    return { kind: 'tiger-only' };
  }
  if (graph.blocks.some((block) => block.type === 'snefru-hash')) {
    return { kind: 'snefru-only' };
  }
  if (graph.blocks.some((block) => block.type === 'haval-hash')) {
    return { kind: 'haval-only' };
  }
  for (const t of ['murmur-hash', 'city-hash', 'xx-hash'] as const) {
    if (graph.blocks.some((block) => block.type === t)) {
      return { kind: 'noncrypto-hash', hashType: t };
    }
  }
  for (const t of ['bcrypt-hash', 'scrypt-hash', 'argon2-hash'] as const) {
    if (graph.blocks.some((block) => block.type === t)) {
      return { kind: 'passhash', hashType: t };
    }
  }
  if (graph.blocks.some((block) => block.type === 'whirlpool-hash')) {
    return { kind: 'whirlpool-only' };
  }
  if (graph.blocks.some((block) => block.type === 'elephant200-encrypt')) {
    return { kind: 'elephant', variant: 'elephant200v2' };
  }
  if (graph.blocks.some((block) => block.type === 'elephant176-encrypt')) {
    return { kind: 'elephant', variant: 'elephant176v2' };
  }
  if (graph.blocks.some((block) => block.type === 'elephant160-encrypt')) {
    return { kind: 'elephant', variant: 'elephant160v2' };
  }
  if (graph.blocks.some((block) => block.type === 'tinyjambu256-encrypt')) {
    return { kind: 'tinyjambu', variant: 'tinyjambu256v2' };
  }
  if (graph.blocks.some((block) => block.type === 'tinyjambu192-encrypt')) {
    return { kind: 'tinyjambu', variant: 'tinyjambu192v2' };
  }
  if (graph.blocks.some((block) => block.type === 'tinyjambu128-encrypt')) {
    return { kind: 'tinyjambu', variant: 'tinyjambu128v2' };
  }
  if (graph.blocks.some((block) => block.type === 'romulus-n-encrypt')) {
    return { kind: 'romulus', variant: 'romulusn' };
  }
  if (graph.blocks.some((block) => block.type === 'romulus-t-encrypt')) {
    return { kind: 'romulus', variant: 'romulust' };
  }
  if (graph.blocks.some((block) => block.type === 'romulus-m-encrypt')) {
    return { kind: 'romulus', variant: 'romulusm' };
  }
  if (graph.blocks.some((block) => block.type === 'schwaemm256256-encrypt')) {
    return { kind: 'sparkle', variant: 'schwaemm256256v2' };
  }
  if (graph.blocks.some((block) => block.type === 'schwaemm256128-encrypt')) {
    return { kind: 'sparkle', variant: 'schwaemm256128v2' };
  }
  if (graph.blocks.some((block) => block.type === 'schwaemm192192-encrypt')) {
    return { kind: 'sparkle', variant: 'schwaemm192192v2' };
  }
  if (graph.blocks.some((block) => block.type === 'schwaemm128128-encrypt')) {
    return { kind: 'sparkle', variant: 'schwaemm128128v2' };
  }
  if (graph.blocks.some((block) => block.type === 'grain-stream')) {
    return { kind: 'grain-stream' };
  }
  if (graph.blocks.some((block) => block.type === 'mickey20-stream')) {
    return { kind: 'mickey-stream' };
  }
  if (graph.blocks.some((block) => block.type === 'trivium-stream')) {
    return { kind: 'trivium-stream' };
  }
  if (graph.blocks.some((block) => block.type === 'e0-stream')) {
    return { kind: 'e0-stream' };
  }
  if (graph.blocks.some((block) => block.type === 'a51-stream')) {
    return { kind: 'a51-stream' };
  }
  if (!graphHasAeadEncrypt(graph) && graph.blocks.some((block) => block.type === 'esch-hash')) {
    return { kind: 'esch-only' };
  }
  return { kind: 'photon' };
}

function detectActiveEncryptBlockId(graph: WorkflowGraph, kind: EngineKind): string | null {
  if (kind.kind === 'esch-only') {
    return null;
  }
  if (kind.kind === 'elephant') {
    if (kind.variant === 'elephant200v2') {
      return graph.blocks.find((block) => block.type === 'elephant200-encrypt')?.id ?? null;
    }
    if (kind.variant === 'elephant176v2') {
      return graph.blocks.find((block) => block.type === 'elephant176-encrypt')?.id ?? null;
    }
    return graph.blocks.find((block) => block.type === 'elephant160-encrypt')?.id ?? null;
  }
  if (kind.kind === 'tinyjambu') {
    const t = tinyJambuEncryptBlockType(kind.variant);
    return graph.blocks.find((block) => block.type === t)?.id ?? null;
  }
  if (kind.kind === 'romulus') {
    const t = romulusEncryptBlockType(kind.variant);
    return graph.blocks.find((block) => block.type === t)?.id ?? null;
  }
  if (kind.kind === 'sparkle') {
    const t = schwaemmEncryptBlockType(kind.variant);
    return graph.blocks.find((block) => block.type === t)?.id ?? null;
  }
  if (kind.kind === 'grain-stream') {
    return graph.blocks.find((block) => block.type === 'grain-stream')?.id ?? null;
  }
  if (kind.kind === 'mickey-stream') {
    return graph.blocks.find((block) => block.type === 'mickey20-stream')?.id ?? null;
  }
  if (kind.kind === 'trivium-stream') {
    return graph.blocks.find((block) => block.type === 'trivium-stream')?.id ?? null;
  }
  if (kind.kind === 'e0-stream') {
    return graph.blocks.find((block) => block.type === 'e0-stream')?.id ?? null;
  }
  if (kind.kind === 'a51-stream') {
    return graph.blocks.find((block) => block.type === 'a51-stream')?.id ?? null;
  }
  return graph.blocks.find((block) => block.type === 'photon-encrypt')?.id ?? null;
}

function hasConnectedPaddingBlock(graph: WorkflowGraph, encryptBlockId: string | null): boolean {
  if (!encryptBlockId) {
    return false;
  }
  const paddingIds = new Set(
    graph.blocks.filter((block) => block.type === 'padding').map((block) => block.id),
  );
  if (paddingIds.size === 0) {
    return false;
  }
  return graph.edges.some(
    (edge) =>
      (paddingIds.has(edge.from) && edge.to === encryptBlockId) ||
      (paddingIds.has(edge.to) && edge.from === encryptBlockId),
  );
}

function isBlockTypeConnectedToBlock(
  graph: WorkflowGraph,
  blockType: BlockType,
  targetBlockId: string,
): boolean {
  const ids = new Set(
    graph.blocks.filter((block) => block.type === blockType).map((block) => block.id),
  );
  if (ids.size === 0) {
    return false;
  }
  return graph.edges.some(
    (edge) =>
      (ids.has(edge.from) && edge.to === targetBlockId) ||
      (ids.has(edge.to) && edge.from === targetBlockId),
  );
}

function parseDataInput(value: string): Uint8Array {
  const hex = normalizeHex(value);
  if (isHexString(hex)) {
    return hexToBytes(hex);
  }
  return encoder.encode(value);
}

function padToBlockSize(data: Uint8Array, blockSize: number, label: string, logs: string[]): Uint8Array {
  if (data.length === 0) {
    const paddedEmpty = new Uint8Array(blockSize);
    logs.push(`padding applied to ${label}: empty -> ${blockSize} bytes`);
    return paddedEmpty;
  }

  const remainder = data.length % blockSize;
  if (remainder === 0) {
    logs.push(`padding skipped for ${label}: already ${blockSize}-byte aligned`);
    return data;
  }

  const targetLength = data.length + (blockSize - remainder);
  const padded = new Uint8Array(targetLength);
  padded.set(data);
  logs.push(`padding applied to ${label}: ${data.length} -> ${targetLength} bytes`);
  return padded;
}

function parseFixedLengthInput(
  value: string,
  requiredBytes: number,
  label: string,
  paddingEnabled: boolean,
  logs: string[],
): Uint8Array {
  const hex = normalizeHex(value);
  const bytes = isHexString(hex) ? hexToBytes(hex) : encoder.encode(value);

  if (bytes.length === requiredBytes) {
    if (paddingEnabled) {
      logs.push(`padding skipped for ${label}: already ${requiredBytes} bytes`);
    }
    return bytes;
  }

  if (!paddingEnabled) {
    throw new Error(`${label} must be exactly ${requiredBytes} bytes`);
  }

  if (bytes.length > requiredBytes) {
    throw new Error(`${label} cannot be larger than ${requiredBytes} bytes`);
  }

  const padded = new Uint8Array(requiredBytes);
  padded.set(bytes);
  logs.push(`padding applied to ${label}: ${bytes.length} -> ${requiredBytes} bytes`);
  return padded;
}

function parseFrameNumber(value: string): number {
  const trimmed = value.trim();
  if (trimmed === '') return 0;
  if (trimmed.toLowerCase().startsWith('0x')) {
    const n = Number.parseInt(trimmed.slice(2), 16);
    return Number.isNaN(n) ? 0 : n;
  }
  const decimal = Number.parseInt(trimmed, 10);
  if (!Number.isNaN(decimal)) return decimal;
  const hex = normalizeHex(trimmed);
  if (isHexString(hex)) return Number.parseInt(hex, 16);
  return 0;
}

function normalizeHex(value: string): string {
  return value.replace(/\s+/g, '').trim();
}

function isHexString(value: string): boolean {
  return value.length > 0 && value.length % 2 === 0 && /^[0-9a-fA-F]+$/.test(value);
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = Number.parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

function toHex(data: Uint8Array): string {
  return Array.from(data)
    .map((item) => item.toString(16).padStart(2, '0'))
    .join('');
}
