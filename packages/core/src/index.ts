export type BlockType =
  | 'text-input'
  | 'ad-input'
  | 'key-input'
  | 'nonce-input'
  | 'iv-input'
  | 'padding'
  | 'photon-encrypt'
  | 'elephant160-encrypt'
  | 'elephant176-encrypt'
  | 'elephant200-encrypt'
  | 'tinyjambu128-encrypt'
  | 'tinyjambu192-encrypt'
  | 'tinyjambu256-encrypt'
  | 'romulus-n-encrypt'
  | 'romulus-t-encrypt'
  | 'romulus-m-encrypt'
  | 'schwaemm128128-encrypt'
  | 'schwaemm192192-encrypt'
  | 'schwaemm256128-encrypt'
  | 'schwaemm256256-encrypt'
  | 'grain-stream'
  | 'mickey20-stream'
  | 'trivium-stream'
  | 'e0-stream'
  | 'a51-stream'
  | 'esch-hash'
  | 'whirlpool-hash'
  | 'tiger-hash'
  | 'snefru-hash'
  | 'haval-hash'
  | 'streebog-hash'
  | 'bcrypt-hash'
  | 'scrypt-hash'
  | 'argon2-hash'
  | 'murmur-hash'
  | 'city-hash'
  | 'xx-hash'
  | 'decrypt'
  | 'hash'
  | 'output';

export interface WorkflowBlock {
  id: string;
  type: BlockType;
  name: string;
  data?: Record<string, unknown>;
}

export interface WorkflowEdge {
  id: string;
  from: string;
  to: string;
}

export interface WorkflowGraph {
  blocks: WorkflowBlock[];
  edges: WorkflowEdge[];
}
