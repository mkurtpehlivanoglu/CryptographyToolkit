export const encryptXoodyak = async ({
  key,
  nonce,
  plaintext,
  ad = '',
}: {
  key: string;
  nonce: string;
  plaintext: string;
  ad?: string;
}): Promise<{ ciphertext: string; tag: string }> => {
  const response = await fetch('/api/xoodyak/encrypt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      key,
      iv: nonce,
      plaintext,
      ad,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'Unknown API Error' }));
    throw new Error(err.error || 'Server error');
  }

  return response.json();
};

export const decryptXoodyak = async ({
  key,
  nonce,
  ciphertext,
  tag,
  ad = '',
}: {
  key: string;
  nonce: string;
  ciphertext: string;
  tag: string;
  ad?: string;
}): Promise<{ plaintext: string }> => {
  const response = await fetch('/api/xoodyak/decrypt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      key,
      iv: nonce,
      ciphertext,
      tag,
      ad,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'Unknown API Error' }));
    throw new Error(err.error || 'Server error');
  }

  return response.json();
};

export const hashXoodyak = async (
  messageHex: string
): Promise<{ hash: string }> => {
  const response = await fetch('/api/xoodyak/hash', {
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
