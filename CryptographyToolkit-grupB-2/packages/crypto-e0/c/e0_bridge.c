#include <stdint.h>
#include <stdlib.h>
#include <string.h>

#include "init.h"
#include "keystream.h"

// Exported wrapper for browser-side calls.
// key:   16 bytes (Kc - 128-bit session key)
// nonce: 10 bytes (6 bytes BD_ADDR + 4 bytes master clock CLK)
// Returns 0 on success, -1 on error.
int e0_stream_encrypt(
  uint8_t *out_ct,
  const uint8_t *in_msg,
  uint64_t in_msg_len,
  const uint8_t *in_key,
  const uint8_t *in_nonce
) {
  if (!out_ct || !in_msg || !in_key || !in_nonce)
    return -1;

  if (in_msg_len == 0) {
    return 0;
  }

  E0_init_param param;
  E0_keystream keystream;

  memcpy(param.kc,   in_key,       16);
  memcpy(param.addr, in_nonce,      6);
  memcpy(param.clk,  in_nonce + 6,  4);

  E0_init(&param, &keystream);

  uint64_t i;
  int b;
  for (i = 0; i < in_msg_len; i++) {
    uint8_t byte = 0;
    for (b = 0; b < 8; b++) {
      byte |= (uint8_t)(keystream.key & 1) << b;
      E0_shift(&keystream);
    }
    out_ct[i] = in_msg[i] ^ byte;
  }

  E0_close(&keystream);
  return 0;
}
