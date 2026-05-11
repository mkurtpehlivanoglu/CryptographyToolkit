/*
 * Bridge: eSTREAM Grain v1 (80-bit key, 64-bit IV) — XOR keystream with message.
 * Core: ref_grain.c / ref_grain.h (GitHub gulshanRaj/Grain_V1_implementation, Grain authors' algorithm).
 */

#include <stdint.h>
#include <stdlib.h>
#include "ref_grain.h"

int grain_stream_xor(
    uint8_t *out_ct,
    const uint8_t *key10,
    const uint8_t *iv8,
    const uint8_t *msg,
    uint32_t msg_len) {
  int key_int[10];
  int iv_int[8];
  int i;

  for (i = 0; i < 10; i++) {
    key_int[i] = (int)key10[i];
  }
  for (i = 0; i < 8; i++) {
    iv_int[i] = (int)iv8[i];
  }

  grain ctx;
  keysetup(&ctx, key_int, 80, 64);
  ivsetup(&ctx, iv_int);

  if (msg_len == 0u) {
    return 0;
  }

  int *pt = (int *)malloc((size_t)msg_len * sizeof(int));
  int *ct = (int *)malloc((size_t)msg_len * sizeof(int));
  if (pt == NULL || ct == NULL) {
    free(pt);
    free(ct);
    return -99;
  }

  for (i = 0; i < (int)msg_len; i++) {
    pt[i] = (int)msg[i];
  }

  encrypt_bytes(&ctx, pt, ct, (int)msg_len);

  for (i = 0; i < (int)msg_len; i++) {
    out_ct[i] = (uint8_t)(ct[i] & 0xff);
  }

  free(pt);
  free(ct);
  return 0;
}
