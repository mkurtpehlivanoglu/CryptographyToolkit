#include <emscripten.h>
#include <stdlib.h>
#include "gost3411-2012-core.h"

// TypeScript tarafında (WASM belleğinde) yer ayırmak için yardımcı fonksiyon
EMSCRIPTEN_KEEPALIVE
unsigned char* streebog_alloc(int size) {
    return (unsigned char*)malloc(size);
}

// İşlem bitince WASM belleğini temizlemek için yardımcı fonksiyon
EMSCRIPTEN_KEEPALIVE
void streebog_free(unsigned char* ptr) {
    free(ptr);
}

/*
 * Ana Streebog Hash Fonksiyonu
 * data: Hashlenecek verinin bellek adresi (pointer)
 * length: Verinin byte cinsinden uzunluğu
 * out: 32 byte (256-bit) veya 64 byte (512-bit) sonucun yazılacağı bellek adresi
 * hash_bit_size: İstenen algoritma boyutu (256 veya 512 olmalıdır)
 */
EMSCRIPTEN_KEEPALIVE
void streebog_hash(const unsigned char *data, unsigned int length, unsigned char *out, int hash_bit_size) {
    // Streebog durum (context) objesi
    GOST34112012Context ctx;
    
    // Algoritmayı istenen bit boyutuna göre başlat (256 veya 512)
    GOST34112012Init(&ctx, hash_bit_size);
    
    // Veriyi hash işlemine sok
    GOST34112012Update(&ctx, data, length);
    
    // İşlemi bitir ve sonucu 'out' dizisine yaz
    GOST34112012Final(&ctx, out);
}