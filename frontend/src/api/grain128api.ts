/**
 * Grain-128AEADv2 Backend API Client
 * Base: /api/v1 (proxied to http://127.0.0.1:8000 by Vite dev server)
 */

const API_BASE = '/api/v1';

// ── Shared input/output types ─────────────────────────────────────────────

export type InputEncoding = 'hex' | 'utf8' | 'base64' | 'bits';
export type OutputEncoding = 'hex' | 'base64' | 'bits' | 'utf8';

export interface EncodedValue {
  value: string;
  encoding: InputEncoding;
}

/** Full multi-format byte representation returned by the backend */
export interface NormalizedBytes {
  byte_length: number;
  bit_length: number;
  hex: string;
  base64: string;
  bits: string;
  bits_lsb_first: string;
  output: string;
}

// ── Format endpoint types ─────────────────────────────────────────────────

export interface FormatFieldRequest {
  value: string;
  input_encoding: InputEncoding;
  output_encoding: OutputEncoding;
  use_padding_tool: boolean;
}

export interface FormatFieldResponse {
  normalized: NormalizedBytes;
}

// ── NIST Core Input types ─────────────────────────────────────────────────

export interface CoreInputPreview {
  associated_data_length_bytes: number;
  plaintext_length_bytes: number;
  encoded_ad_length: NormalizedBytes;
  associated_data: NormalizedBytes;
  plaintext: NormalizedBytes;
  padding_byte: NormalizedBytes;
  core_input_m0: NormalizedBytes;
  mask_for_encrypted_region_bits: string;
  mask_for_encrypted_region_length_bits: number;
}

// ── Encrypt ───────────────────────────────────────────────────────────────

export interface GrainEncryptRequest {
  key: EncodedValue;
  nonce: EncodedValue;                // IV in Grain-128AEAD terminology
  plaintext: EncodedValue;
  associated_data: EncodedValue;
  output_encoding: OutputEncoding;
  include_normalized_inputs?: boolean;
  include_core_input_preview?: boolean;
}

export interface GrainEncryptResponse {
  implemented: boolean;
  message: string;
  ciphertext: NormalizedBytes;
  tag: NormalizedBytes;
  nist_ciphertext_with_tag: NormalizedBytes;
  core_input_preview?: CoreInputPreview | null;
  normalized_inputs?: unknown | null;
}

export async function encryptGrain128(
  req: GrainEncryptRequest
): Promise<GrainEncryptResponse> {
  const res = await fetch(`${API_BASE}/grain128aeadv2/encrypt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(
      Array.isArray(err.detail)
        ? err.detail.map((d: { msg: string }) => d.msg).join(', ')
        : (err.detail ?? `HTTP ${res.status}`)
    );
  }
  return res.json();
}

// ── Decrypt ───────────────────────────────────────────────────────────────

export interface GrainDecryptRequest {
  key: EncodedValue;
  nonce: EncodedValue;
  ciphertext: EncodedValue;
  tag: EncodedValue;
  associated_data: EncodedValue;
  output_encoding: OutputEncoding;
  include_normalized_inputs?: boolean;
  include_core_input_preview?: boolean;
}

export interface GrainDecryptResponse {
  implemented: boolean;
  message: string;
  valid: boolean;
  plaintext: NormalizedBytes;
  core_input_preview?: CoreInputPreview | null;
  normalized_inputs?: unknown | null;
}

export async function decryptGrain128(
  req: GrainDecryptRequest
): Promise<GrainDecryptResponse> {
  const res = await fetch(`${API_BASE}/grain128aeadv2/decrypt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(
      Array.isArray(err.detail)
        ? err.detail.map((d: { msg: string }) => d.msg).join(', ')
        : (err.detail ?? `HTTP ${res.status}`)
    );
  }
  return res.json();
}

// ── Parameters ────────────────────────────────────────────────────────────

export interface AlgorithmParameters {
  algorithm: string;
  key_bits: number;
  nonce_bits: number;
  tag_bits: number;
  plaintext: string;
  associated_data: string;
  nist_core_input: string;
  nonce_rule: string;
}

export async function getAlgorithmParameters(): Promise<AlgorithmParameters> {
  const res = await fetch(`${API_BASE}/grain128aeadv2/parameters`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// ── Health ────────────────────────────────────────────────────────────────

export async function checkHealth(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
