import type { NormalizedBytes, CoreInputPreview } from '../api/grain128api';

export type { NormalizedBytes, CoreInputPreview };

export type PortType = 'plaintext' | 'key' | 'iv' | 'ciphertext' | 'tag' | 'ad';

export interface NodeBaseData {
  label: string;
  progress: number;
  processed: boolean;
  error?: string;
  [key: string]: unknown;
}

export interface InputNodeData extends NodeBaseData {
  type: 'input';
  value: string;
  format: 'text' | 'hex';
  outputType: 'plaintext';
  padding: boolean;
}

export interface KeyNodeData extends NodeBaseData {
  type: 'key';
  keyValue: string;
  ivValue: string;
}

export interface Grain128NodeData extends NodeBaseData {
  type: 'grain128';
  mode?: 'encrypt' | 'decrypt';
  keyInput?: string;
  ivInput?: string;
  plaintextInput?: string;
  adInput?: string;
  ciphertextOutput?: string;
  tagOutput?: string;
  ciphertextBase64?: string;
  tagBase64?: string;
  nistCiphertextWithTag?: string;
  lfsrState?: number[];
  nfsrState?: number[];
  currentRound?: number;
  implemented?: boolean;
  apiMessage?: string;
  coreInputPreview?: CoreInputPreview | null;
}

export interface OutputNodeData extends NodeBaseData {
  type: 'output';
  ciphertextInput?: string;
  ciphertextBase64?: string;
  tagInput?: string;
  tagBase64?: string;
  nistCiphertextWithTag?: string;
  implemented?: boolean;
  sourceMode?: 'encrypt' | 'decrypt';
  format: 'hex' | 'base64';
}

export interface HashOutputNodeData extends NodeBaseData {
  type: 'hashOutput';
  hashInput?: string;
  hashBase64?: string;
  implemented?: boolean;
  format: 'hex' | 'base64';
}

export interface SBoxNodeData extends NodeBaseData {
  type: 'sboxNode';
  selectedSBox: string;
  customSBoxInput?: string;
  inputText?: string;
  outputText?: string;
}

export interface XoodyakNodeData extends NodeBaseData {
  type: 'xoodyak';
  mode: 'encrypt' | 'decrypt';
  keyInput?: string;
  ivInput?: string;
  plaintextInput?: string;
  adInput?: string;
  ciphertextOutput?: string;
  tagOutput?: string;
  ciphertextBase64?: string;
  tagBase64?: string;
  nistCiphertextWithTag?: string;
  xoodooState?: number[];
  currentPhase?: string;
  implemented?: boolean;
  apiMessage?: string;
}

export interface XoodyakHashNodeData extends NodeBaseData {
  type: 'xoodyakHash';
  messageInput?: string;
  hashOutput?: string;
  currentPhase?: string;
  implemented?: boolean;
  apiMessage?: string;
}

export interface ElephantNodeData extends NodeBaseData {
  type: 'elephant';
  mode: 'encrypt' | 'decrypt';
  variant?: '160' | '176' | '200';
  keyInput?: string;
  ivInput?: string;
  plaintextInput?: string;
  adInput?: string;
  ciphertextOutput?: string;
  tagOutput?: string;
  ciphertextBase64?: string;
  tagBase64?: string;
  nistCiphertextWithTag?: string;
  implemented?: boolean;
  apiMessage?: string;
}

export interface PhotonBeetleNodeData extends NodeBaseData {
  type: 'photonbeetle';
  mode: 'encrypt' | 'decrypt';
  variant?: '128' | '32';
  keyInput?: string;
  ivInput?: string;
  plaintextInput?: string;
  adInput?: string;
  ciphertextOutput?: string;
  tagOutput?: string;
  ciphertextBase64?: string;
  tagBase64?: string;
  nistCiphertextWithTag?: string;
  implemented?: boolean;
  apiMessage?: string;
}

export interface PhotonBeetleHashNodeData extends NodeBaseData {
  type: 'photonBeetleHash';
  messageInput?: string;
  hashOutput?: string;
  implemented?: boolean;
  apiMessage?: string;
}

export interface CryptoHashNodeData extends NodeBaseData {
  type: 'cryptoHash';
  hashOutput?: string;
  outputBits?: number;
  passes?: number;
}

export interface PasswordHashNodeData extends NodeBaseData {
  type: 'passwordHash';
  algorithm?: 'bcrypt' | 'scrypt' | 'argon2';
  hashOutput?: string;
  cost?: number;
  scryptN?: number;
  scryptR?: number;
  scryptP?: number;
  argonMemory?: number;
  argonIterations?: number;
  argonParallelism?: number;
}

export interface NonCryptoHashNodeData extends NodeBaseData {
  type: 'nonCryptoHash';
  algorithm?: 'murmur' | 'city' | 'xx';
  bits?: number;
  seed?: number;
  hashOutput?: string;
}

export interface GroupAHashNodeData extends NodeBaseData {
  type: 'groupAHash';
  hashOutput?: string;
  variant?: string;
}

export interface ExtraAeadNodeData extends NodeBaseData {
  type: 'extraAead';
  mode: 'encrypt' | 'decrypt';
  ciphertext?: string;
  tag?: string;
  plaintext?: string;
  nist_ciphertext_with_tag?: string;
  ciphertextOutput?: string;
  tagOutput?: string;
  plaintextOutput?: string;
}

export interface StreamCipherNodeData extends NodeBaseData {
  type: 'streamCipher';
  mode: 'encrypt' | 'decrypt';
  ciphertext?: string;
  plaintext?: string;
  streamIndex?: number; // for salsa20
  ciphertextOutput?: string;
}

export type CryptoNodeData =
  | InputNodeData
  | KeyNodeData
  | Grain128NodeData
  | OutputNodeData
  | HashOutputNodeData
  | XoodyakNodeData
  | XoodyakHashNodeData
  | ElephantNodeData
  | PhotonBeetleNodeData
  | PhotonBeetleHashNodeData
  | SBoxNodeData
  | CryptoHashNodeData
  | PasswordHashNodeData
  | NonCryptoHashNodeData
  | GroupAHashNodeData
  | ExtraAeadNodeData
  | StreamCipherNodeData
  | Record<string, unknown>;

export type NodeType = 
  | 'inputNode' 
  | 'keyNode' 
  | 'grain128Node' 
  | 'outputNode' 
  | 'hashOutputNode' 
  | 'xoodyakNode' 
  | 'xoodyakHashNode'
  | 'elephantNode'
  | 'photonBeetleNode'
  | 'photonBeetleHashNode'
  | 'sboxNode'
  | 'sboxAnalyzerNode'
  | 'tigerNode'
  | 'whirlpoolNode'
  | 'snefruNode'
  | 'havalNode'
  | 'streebogNode'
  | 'passwordHashNode'
  | 'nonCryptoHashNode'
  | 'md5Node'
  | 'sha1Node'
  | 'sha2Node'
  | 'sha3Node'
  | 'blake2Node'
  | 'ripemd160Node'
  | 'gostNode'
  | 'asconNode'
  | 'giftCofbNode'
  | 'isapNode'
  | 'rc4Node'
  | 'chacha20Node'
  | 'salsa20Node'
  | 'hc128Node'
  | 'hc256Node'
  | 'rabbitNode'
  | 'a51Node'
  | 'e0Node'
  | 'triviumNode'
  | 'mickeyNode'
  | 'grainStreamNode'
  | 'tinyjambuNode'
  | 'romulusNode'
  | 'schwaemmNode'
  | 'eschNode';

export interface PaletteItem {
  nodeType: NodeType;
  label: string;
  description: string;
  icon: string;
  color: string;
}
