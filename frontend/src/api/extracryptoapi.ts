const API_URL = "http://localhost:5000";

export interface ExtraCryptoRequest {
  key: string; // hex
  nonce?: string; // hex
  plaintext?: string; // hex (for encrypt)
  ciphertext?: string; // hex (for decrypt)
  tag?: string; // hex (for decrypt)
  ad?: string; // hex
  stream_index?: number; // for salsa20
}

export interface ExtraCryptoResponse {
  ciphertext?: string;
  tag?: string;
  plaintext?: string;
  implemented: boolean;
  error?: string;
}

export const extraCryptoCall = async (
  algoId: string,
  operation: "encrypt" | "decrypt",
  payload: ExtraCryptoRequest
): Promise<ExtraCryptoResponse> => {
  const response = await fetch(`${API_URL}/v1/extra_crypto/${algoId}/${operation}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...payload,
      nonce: payload.nonce || "",
      ad: payload.ad || "",
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP ${response.status}`);
  }

  return response.json();
};

export interface EschRequest {
  message: string; // hex
  variant?: 'esch256' | 'esch384';
}

export interface EschResponse {
  hash?: string;
  implemented: boolean;
  error?: string;
}

export const eschHashCall = async (
  payload: EschRequest
): Promise<EschResponse> => {
  const response = await fetch(`${API_URL}/v1/extra_crypto/esch/hash`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP ${response.status}`);
  }

  return response.json();
};
