#include <stdint.h>

#include "crypto_hash.h"

int esch384_crypto_hash(uint8_t *out, const uint8_t *in, uint64_t inlen) {
  return crypto_hash(out, in, inlen);
}
