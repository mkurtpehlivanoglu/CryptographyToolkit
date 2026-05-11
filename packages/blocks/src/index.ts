import type { BlockType, WorkflowBlock } from '../../core/src/index';

export const BLOCK_CATALOG: Array<{ type: BlockType; name: string }> = [
  { type: 'text-input', name: 'Text Input' },
  { type: 'ad-input', name: 'Associated Data' },
  { type: 'key-input', name: 'Key Input' },
  { type: 'nonce-input', name: 'Nonce Input' },
  { type: 'iv-input', name: 'IV Input' },
  { type: 'padding', name: 'Padding' },
  { type: 'photon-encrypt', name: 'PHOTON-Beetle Encrypt' },
  { type: 'elephant160-encrypt', name: 'Elephant-160 Encrypt (v2)' },
  { type: 'elephant176-encrypt', name: 'Elephant-176 Encrypt (v2)' },
  { type: 'elephant200-encrypt', name: 'Elephant-200 Encrypt (v2)' },
  { type: 'tinyjambu128-encrypt', name: 'TinyJAMBU-128 Encrypt (v2)' },
  { type: 'tinyjambu192-encrypt', name: 'TinyJAMBU-192 Encrypt (v2)' },
  { type: 'tinyjambu256-encrypt', name: 'TinyJAMBU-256 Encrypt (v2)' },
  { type: 'romulus-n-encrypt', name: 'Romulus-N Encrypt' },
  { type: 'romulus-t-encrypt', name: 'Romulus-T Encrypt' },
  { type: 'romulus-m-encrypt', name: 'Romulus-M Encrypt' },
  { type: 'schwaemm128128-encrypt', name: 'SCHWAEMM 128-128 (v2)' },
  { type: 'schwaemm192192-encrypt', name: 'SCHWAEMM 192-192 (v2)' },
  { type: 'schwaemm256128-encrypt', name: 'SCHWAEMM 256-128 (v2)' },
  { type: 'schwaemm256256-encrypt', name: 'SCHWAEMM 256-256 (v2)' },
  { type: 'grain-stream', name: 'Grain (eSTREAM v1 stream)' },
  { type: 'mickey20-stream', name: 'Mickey 2.0 Stream' },
  { type: 'trivium-stream', name: 'Trivium (stream)' },
  { type: 'e0-stream', name: 'E0 Stream (Bluetooth)' },
  { type: 'a51-stream', name: 'A5/1 Stream (GSM)' },
  { type: 'esch-hash', name: 'ESCH Hash (256+384)' },
  { type: 'whirlpool-hash', name: 'Whirlpool' },
  { type: 'tiger-hash', name: 'Tiger' },
  { type: 'snefru-hash', name: 'Snefru' },
  { type: 'haval-hash', name: 'HAVAL' },
  { type: 'streebog-hash', name: 'Streebog' },
  { type: 'bcrypt-hash', name: 'Bcrypt' },
  { type: 'scrypt-hash', name: 'Scrypt' },
  { type: 'argon2-hash', name: 'Argon2' },
  { type: 'murmur-hash', name: 'MurmurHash' },
  { type: 'city-hash', name: 'CityHash' },
  { type: 'xx-hash', name: 'xxHash' },
  { type: 'output', name: 'Output' },
];

export function createBlock(type: BlockType, id: string): WorkflowBlock {
  const catalogItem = BLOCK_CATALOG.find((item) => item.type === type);
  return {
    id,
    type,
    name: catalogItem?.name ?? type,
    data: {},
  };
}
