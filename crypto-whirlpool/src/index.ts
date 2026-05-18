/**
 * Whirlpool Hash Algorithm (TypeScript Adapter)
 * 
 * Uses the pure-JS dependency-free implementation from whirlpool-hash.
 */
// @ts-ignore
import { Whirlpool } from './whirlpool-hash.js';

export async function whirlpoolHash(message: Uint8Array): Promise<Uint8Array> {
  // Convert Uint8Array to binary string expected by the Hasher
  let binaryString = '';
  // Avoid Maximum call stack size exceeded for very large arrays by using chunks or simple loop
  for (let i = 0; i < message.length; i++) {
    binaryString += String.fromCharCode(message[i]);
  }
  
  const hasher = new Whirlpool();
  hasher.update(binaryString);
  
  // finalize() returns a binary string of the hash (length = 64)
  const hashBinString = hasher.finalize();
  
  // Convert back to Uint8Array
  const result = new Uint8Array(64);
  for (let i = 0; i < 64; i++) {
    result[i] = hashBinString.charCodeAt(i);
  }
  
  return result;
}
