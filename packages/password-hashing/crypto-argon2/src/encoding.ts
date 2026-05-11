const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function encodeBase64NoPad(data: Uint8Array): string {
  let result = '';
  for (let i = 0; i < data.length; i += 3) {
    const b0 = data[i];
    const b1 = i + 1 < data.length ? data[i + 1] : 0;
    const b2 = i + 2 < data.length ? data[i + 2] : 0;

    const n = (b0 << 16) | (b1 << 8) | b2;

    result += BASE64_CHARS[(n >> 18) & 63];
    result += BASE64_CHARS[(n >> 12) & 63];
    if (i + 1 < data.length) {
      result += BASE64_CHARS[(n >> 6) & 63];
    }
    if (i + 2 < data.length) {
      result += BASE64_CHARS[n & 63];
    }
  }
  return result;
}

export function decodeBase64NoPad(base64: string): Uint8Array {
  // Add padding back if necessary to use a standard logic, or decode manually
  let padLength = 0;
  if (base64.length % 4 === 2) padLength = 2;
  else if (base64.length % 4 === 3) padLength = 1;
  
  const padded = base64 + '='.repeat(padLength);
  
  // Decoding
  const lookup = new Uint8Array(256);
  for (let i = 0; i < BASE64_CHARS.length; i++) {
    lookup[BASE64_CHARS.charCodeAt(i)] = i;
  }
  
  let bufferLength = (padded.length * 3) / 4;
  if (padded[padded.length - 1] === '=') bufferLength--;
  if (padded[padded.length - 2] === '=') bufferLength--;
  
  const result = new Uint8Array(bufferLength);
  let p = 0;
  
  for (let i = 0; i < padded.length; i += 4) {
    const c0 = lookup[padded.charCodeAt(i)];
    const c1 = lookup[padded.charCodeAt(i + 1)];
    const c2 = padded.charCodeAt(i + 2) === 61 ? 0 : lookup[padded.charCodeAt(i + 2)];
    const c3 = padded.charCodeAt(i + 3) === 61 ? 0 : lookup[padded.charCodeAt(i + 3)];
    
    const n = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    
    result[p++] = (n >> 16) & 255;
    if (p < bufferLength) result[p++] = (n >> 8) & 255;
    if (p < bufferLength) result[p++] = n & 255;
  }
  
  return result;
}
