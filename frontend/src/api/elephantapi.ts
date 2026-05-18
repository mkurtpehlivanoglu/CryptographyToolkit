export const encryptElephant = async ({
  key,
  nonce,
  plaintext,
  ad = '',
  variant = '160',
}: {
  key: string;
  nonce: string;
  plaintext: string;
  ad?: string;
  variant?: '160' | '176' | '200';
}): Promise<{ ciphertext: string; tag: string }> => {
  const response = await fetch('/api/elephant/encrypt', {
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

export const decryptElephant = async ({
  key,
  nonce,
  ciphertext,
  tag,
  ad = '',
  variant = '160',
}: {
  key: string;
  nonce: string;
  ciphertext: string;
  tag: string;
  ad?: string;
  variant?: '160' | '176' | '200';
}): Promise<{ plaintext: string; message: string }> => {
  const response = await fetch('/api/elephant/decrypt', {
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
