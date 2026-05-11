/*
 * MICKEY 2.0 stream cipher — adapted from crypto-mickey-2.0-master/mickey2.c
 * (Babbage & Dodd). 80-bit key, 40-bit IV; XOR keystream with message bytes.
 *
 * Fixes vs. reference: copy updated state back into r/s (reference assignments
 * were no-ops), and guard tap index so k does not read past the tap table.
 */

#include <stdint.h>
#include <string.h>

static int xorr(int a, int b) {
  return (a == b) ? 0 : 1;
}

static int andd(int a, int b) {
  return (a == 1 && b == 1) ? 1 : 0;
}

static void clock_r(int r[], int input_bit_r, int control_bit_r) {
  static const int tap[] = {
      0,  1,  3,  4,  5,  6,  9,  12, 13, 16, 19, 20, 21, 22, 25, 28, 37, 38, 41, 42,
      45, 46, 50, 52, 54, 56, 58, 60, 61, 63, 64, 65, 66, 67, 71, 72, 79, 80, 81, 82,
      87, 88, 89, 90, 91, 92, 94, 95, 96, 97,
  };
  const int tap_len = (int)(sizeof(tap) / sizeof(tap[0]));
  int r_clocked[100];
  int feedback_bit = xorr(r[99], input_bit_r);
  int k = 0;

  for (int i = 0; i < 100; i++) {
    if (i == 0) {
      r_clocked[i] = 0;
    } else {
      r_clocked[i] = r[i - 1];
    }
    if (k < tap_len && i == tap[k]) {
      r_clocked[i] = xorr(r_clocked[i], feedback_bit);
      k++;
    }
    if (control_bit_r == 1) {
      r_clocked[i] = xorr(r_clocked[i], r[i]);
    }
  }
  memcpy(r, r_clocked, sizeof(r_clocked));
}

static void clock_s(int s[], int input_bit_s, int control_bit_s) {
  /* Same tables as mickey2.c (100 elements; indices 0 and 99 unused in middle loop). */
  static const int comp0[] = {
      0, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 1, 1, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1,
      1, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1,
      1, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 0,
      1, 0, 0, 0, 0, 0, 0, 1, 1, 0,
  };
  static const int comp1[] = {
      0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0,
      1, 1, 1, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 0,
      0, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 0,
      0, 0, 1, 0, 0, 1, 1, 0, 0, 0,
  };
  static const int fb0[] = {
      1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0,
      0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1, 1, 1,
      0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 0, 1, 1, 0, 1, 1, 1, 0, 0,
      1, 1, 1, 0, 0, 1, 1, 0, 0, 0,
  };
  static const int fb1[] = {
      1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0,
      1, 0, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1,
      0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
  };

  int s_i[100];
  int s_clocked[100];
  int feedback_bit = xorr(s[99], input_bit_s);

  s_i[0] = 0;
  s_i[99] = s[98];
  for (int i = 1; i < 99; i++) {
    s_i[i] = xorr(s[i - 1], andd(xorr(s[i], comp0[i]), xorr(s[i + 1], comp1[i])));
  }

  if (control_bit_s == 0) {
    for (int i = 0; i < 100; i++) {
      s_clocked[i] = xorr(s_i[i], andd(fb0[i], feedback_bit));
    }
  } else {
    for (int i = 0; i < 100; i++) {
      s_clocked[i] = xorr(s_i[i], andd(fb1[i], feedback_bit));
    }
  }
  memcpy(s, s_clocked, sizeof(s_clocked));
}

static void clock_kg(int r[], int s[], int mixing, int input_bit) {
  int control_bit_r = xorr(s[34], r[67]);
  int control_bit_s = xorr(s[67], r[33]);
  int input_bit_r = (mixing == 1) ? xorr(input_bit, s[50]) : input_bit;
  int input_bit_s = input_bit;
  clock_r(r, input_bit_r, control_bit_r);
  clock_s(s, input_bit_s, control_bit_s);
}

int mickey20_stream_xor(
    uint8_t *out,
    const uint8_t *key10,
    const uint8_t *iv,
    uint32_t iv_len_bytes,
    const uint8_t *msg,
    uint32_t msg_len) {
  int key[80];
  int iv_bits[80];
  int r[100];
  int s[100];

  if (iv_len_bytes < 1u || iv_len_bytes > 10u) {
    return -2;
  }

  for (int i = 0; i < 80; i++) {
    key[i] = (key10[i / 8] >> (7 - (i % 8))) & 1;
  }

  int iv_bit_count = (int)(iv_len_bytes * 8u);
  for (int i = 0; i < iv_bit_count; i++) {
    iv_bits[i] = (iv[i / 8] >> (7 - (i % 8))) & 1;
  }

  for (int i = 0; i < 100; i++) {
    r[i] = 0;
    s[i] = 0;
  }

  for (int i = 0; i < iv_bit_count; i++) {
    clock_kg(r, s, 1, iv_bits[i]);
  }
  for (int i = 0; i < 80; i++) {
    clock_kg(r, s, 1, key[i]);
  }
  for (int i = 0; i < 100; i++) {
    clock_kg(r, s, 1, 0);
  }

  for (uint32_t b = 0; b < msg_len; b++) {
    uint8_t ks_byte = 0;
    for (int bit = 0; bit < 8; bit++) {
      int zb = xorr(r[0], s[0]);
      ks_byte = (uint8_t)((ks_byte << 1) | (zb & 1));
      clock_kg(r, s, 0, 0);
    }
    out[b] = (uint8_t)(msg[b] ^ ks_byte);
  }

  return 0;
}
