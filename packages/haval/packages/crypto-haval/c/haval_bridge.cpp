#include <emscripten.h>
#include <string.h>
// HAVAL kodlarının bulunduğu dizini gösteriyoruz
#include "../../../photon-beetle/Implementations/haval/haval.hpp"

extern "C" {
    EMSCRIPTEN_KEEPALIVE
    void haval_hash(const char* input, unsigned char* output, int passes, int hash_length) {
        // C++ template yapısı çalışma zamanı (runtime) değişkeni alamayacağı için 
        // tüm olası kombinasyonları if-else bloklarıyla kapsıyoruz.
        
        if (passes == 3) {
            if (hash_length == 128) { auto h = haval::haval_string<3, 128>(input); memcpy(output, h.data(), 16); }
            else if (hash_length == 160) { auto h = haval::haval_string<3, 160>(input); memcpy(output, h.data(), 20); }
            else if (hash_length == 192) { auto h = haval::haval_string<3, 192>(input); memcpy(output, h.data(), 24); }
            else if (hash_length == 224) { auto h = haval::haval_string<3, 224>(input); memcpy(output, h.data(), 28); }
            else if (hash_length == 256) { auto h = haval::haval_string<3, 256>(input); memcpy(output, h.data(), 32); }
        } 
        else if (passes == 4) {
            if (hash_length == 128) { auto h = haval::haval_string<4, 128>(input); memcpy(output, h.data(), 16); }
            else if (hash_length == 160) { auto h = haval::haval_string<4, 160>(input); memcpy(output, h.data(), 20); }
            else if (hash_length == 192) { auto h = haval::haval_string<4, 192>(input); memcpy(output, h.data(), 24); }
            else if (hash_length == 224) { auto h = haval::haval_string<4, 224>(input); memcpy(output, h.data(), 28); }
            else if (hash_length == 256) { auto h = haval::haval_string<4, 256>(input); memcpy(output, h.data(), 32); }
        } 
        else if (passes == 5) {
            if (hash_length == 128) { auto h = haval::haval_string<5, 128>(input); memcpy(output, h.data(), 16); }
            else if (hash_length == 160) { auto h = haval::haval_string<5, 160>(input); memcpy(output, h.data(), 20); }
            else if (hash_length == 192) { auto h = haval::haval_string<5, 192>(input); memcpy(output, h.data(), 24); }
            else if (hash_length == 224) { auto h = haval::haval_string<5, 224>(input); memcpy(output, h.data(), 28); }
            else if (hash_length == 256) { auto h = haval::haval_string<5, 256>(input); memcpy(output, h.data(), 32); }
        }
    }
}