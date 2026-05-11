#include <stdint.h>
#include <stddef.h>

int trivium_encrypt(
  uint8_t *out_ct,
  uint8_t *out_tag,
  const uint8_t *in_msg,
  uint64_t in_msg_len,
  const uint8_t *in_ad,
  uint64_t in_ad_len,
  const uint8_t *in_nonce,
  const uint8_t *in_key
) {
  // Trivium uses an 80-bit key (10 bytes) and 80-bit IV/nonce (10 bytes).
  // It produces no tag (tag size 0) and ignores associated data.
  
  uint8_t s[288];
  for (int i = 0; i < 288; i++) s[i] = 0;
  
  // Load Key
  for (int i = 0; i < 10; i++) {
    for (int j = 0; j < 8; j++) {
      s[i * 8 + j] = (in_key[9 - i] >> (7 - j)) & 1;
    }
  }
  
  // Load IV
  for (int i = 0; i < 10; i++) {
    for (int j = 0; j < 8; j++) {
      s[93 + i * 8 + j] = (in_nonce[9 - i] >> (7 - j)) & 1;
    }
  }
  
  // Set bits 285..287 to 1
  s[285] = 1;
  s[286] = 1;
  s[287] = 1;
  
  // Initialization: 4 full cycles = 4 * 288 = 1152 steps
  for (int step = 0; step < 1152; step++) {
    uint8_t t1 = s[65] ^ s[92];
    uint8_t t2 = s[161] ^ s[176];
    uint8_t t3 = s[242] ^ s[287];
    
    uint8_t updated_t1 = t1 ^ (s[90] & s[91]) ^ s[170];
    uint8_t updated_t2 = t2 ^ (s[174] & s[175]) ^ s[263];
    uint8_t updated_t3 = t3 ^ (s[285] & s[286]) ^ s[68];
    
    // Shift C
    for (int i = 287; i > 177; i--) s[i] = s[i-1];
    s[177] = updated_t2;
    // Shift B
    for (int i = 176; i > 93; i--) s[i] = s[i-1];
    s[93] = updated_t1;
    // Shift A
    for (int i = 92; i > 0; i--) s[i] = s[i-1];
    s[0] = updated_t3;
  }
  
  // Keystream generation and encryption
  for (uint64_t byte_idx = 0; byte_idx < in_msg_len; byte_idx++) {
    uint8_t ks_byte = 0;
    for (int bit = 0; bit < 8; bit++) {
      uint8_t t1 = s[65] ^ s[92];
      uint8_t t2 = s[161] ^ s[176];
      uint8_t t3 = s[242] ^ s[287];
      
      uint8_t z = t1 ^ t2 ^ t3;
      ks_byte |= (z << bit);
      
      uint8_t updated_t1 = t1 ^ (s[90] & s[91]) ^ s[170];
      uint8_t updated_t2 = t2 ^ (s[174] & s[175]) ^ s[263];
      uint8_t updated_t3 = t3 ^ (s[285] & s[286]) ^ s[68];
      
      for (int i = 287; i > 177; i--) s[i] = s[i-1];
      s[177] = updated_t2;
      for (int i = 176; i > 93; i--) s[i] = s[i-1];
      s[93] = updated_t1;
      for (int i = 92; i > 0; i--) s[i] = s[i-1];
      s[0] = updated_t3;
    }
    out_ct[byte_idx] = in_msg[byte_idx] ^ ks_byte;
  }
  
  return 0;
}
