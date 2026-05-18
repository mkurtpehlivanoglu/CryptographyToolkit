const API_BASE = '/api';

export async function analyzeSBox(sboxArray: number[]): Promise<any> {
  const res = await fetch(`${API_BASE}/sbox/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sbox: sboxArray }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `SBox Analysis failed (${res.status})`);
  }
  return res.json();
}
