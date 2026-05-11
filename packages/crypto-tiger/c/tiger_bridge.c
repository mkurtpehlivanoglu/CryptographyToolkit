#include <stdint.h>
#include <stdlib.h>
#include <string.h>

typedef unsigned long long int word64;

// The tiger function provided by tiger.c
extern void tiger(word64 *str, word64 length, word64 res[3]);

void tiger_hash_wasm(const uint8_t *in_msg, uint64_t in_msg_len, uint8_t *out_hash) {
    word64 res[3] = {0};
    
    tiger((word64 *)in_msg, (word64)in_msg_len, res);
    
    memcpy(out_hash, res, 24);
}
