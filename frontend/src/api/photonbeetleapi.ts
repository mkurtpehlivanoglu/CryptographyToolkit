export const encryptPhotonBeetle = async ({
  key,
  nonce,
  plaintext,
  ad = '',
  variant = '128',
}: {
  key: string;
  nonce: string;
  plaintext: string;
  ad?: string;
  variant?: '128' | '32';
}): Promise<{ ciphertext: string; tag: string }> => {
  const response = await fetch('/api/photonbeetle/encrypt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      key,
      iv: nonce,
      plaintext,
      ad,
      variant,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'Unknown API Error' }));
    throw new Error(err.error || 'Server error');
  }

  return response.json();
};

export const decryptPhotonBeetle = async ({
  key,
  nonce,
  ciphertext,
  tag,
  ad = '',
  variant = '128',
}: {
  key: string;
  nonce: string;
  ciphertext: string;
  tag: string;
  ad?: string;
  variant?: '128' | '32';
}): Promise<{ plaintext: string; message: string }> => {
  const response = await fetch('/api/photonbeetle/decrypt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      key,
      iv: nonce,
      ciphertext,
      tag,
      ad,
      variant,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'Unknown API Error' }));
    throw new Error(err.error || 'Server error');
  }

  return response.json();
};


export const hashPhotonBeetle = async (
  messageHex: string
): Promise<{ hash: string }> => {
  const response = await fetch('/api/photonbeetle/hash', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: messageHex,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'Unknown API Error' }));
    throw new Error(err.error || 'Server error');
  }

  return response.json();
};
