import sys
import ctypes
from pathlib import Path

# ── Paths ─────────────────────────────────────────────────────────────────────

BASE_DIR = Path(__file__).parent.resolve()

# ── Rabbit import ─────────────────────────────────────────────────────────────

_RABBIT_AVAILABLE = False
_RabbitCipher = None

try:
    sys.path.insert(0, str(BASE_DIR / 'rabbit'))
    from Rabbit_Cipher import Rabbit as _RabbitCipher  # type: ignore
    _RABBIT_AVAILABLE = True
    print("[OK] Rabbit_Cipher yüklendi")
except Exception as _e:
    print(f"[WARN] Rabbit_Cipher import edilemedi: {_e}")

# ── HC-256 import ─────────────────────────────────────────────────────────────

_HC256_AVAILABLE = False
_HC256Class = None

try:
    sys.path.insert(0, str(BASE_DIR / 'hc256'))
    from hc256 import HC256 as _HC256Class  # type: ignore
    _HC256_AVAILABLE = True
    print("[OK] HC256 yüklendi")
except Exception as _e:
    print(f"[WARN] HC256 import edilemedi: {_e}")

# ── RC4 import ───────────────────────────────────────────────────────────────

_RC4_AVAILABLE = False
_RC4KSA        = None
_RC4PRGA       = None
_rc4_test_fn   = None

try:
    sys.path.insert(0, str(BASE_DIR / 'rc4'))
    from rc4 import KSA as _RC4KSA, PRGA as _RC4PRGA, test as _rc4_test_fn  # type: ignore
    _RC4_AVAILABLE = True
    print("[OK] RC4 yüklendi")
except Exception as _e:
    print(f"[WARN] RC4 import edilemedi: {_e}")

# ── ChaCha20-Poly1305 import ───────────────────────────────────────────────────

try:
    from chacha20poly1305_wrapper import encrypt as chacha20poly1305_encrypt_impl
    from chacha20poly1305_wrapper import decrypt as chacha20poly1305_decrypt_impl
    CHACHA20POLY1305_AVAILABLE    = True
    CHACHA20POLY1305_IMPORT_ERROR = None
    print("[OK] chacha20poly1305_wrapper yüklendi")
except Exception as _e:
    chacha20poly1305_encrypt_impl = None  # type: ignore
    chacha20poly1305_decrypt_impl = None  # type: ignore
    CHACHA20POLY1305_AVAILABLE    = False
    CHACHA20POLY1305_IMPORT_ERROR = str(_e)
    print(f"[WARN] chacha20poly1305_wrapper import edilemedi: {_e}")


# ══════════════════════════════════════════════════════════════════════════════
# DLL Loader — Generic NIST AEAD API Wrapper
# ══════════════════════════════════════════════════════════════════════════════

class AEADAlgorithm:
    """
    NIST AEAD API'yi uygulayan herhangi bir DLL için genel sarmalayıcı.

    DLL imzaları (NIST AEAD standart API):
        int crypto_aead_encrypt(c, clen, m, mlen, ad, adlen, nsec, npub, k)
        int crypto_aead_decrypt(m, mlen, nsec, c, clen, ad, adlen, npub, k)
    """

    def __init__(self, dll_name: str, key_bytes: int, nonce_bytes: int, tag_bytes: int, display_name: str):
        self.key_bytes   = key_bytes
        self.nonce_bytes = nonce_bytes
        self.tag_bytes   = tag_bytes
        self.display_name = display_name
        self.available   = False
        self.lib         = None
        self._load(dll_name)

    def _load(self, dll_name: str):
        dll_path = BASE_DIR / dll_name
        if not dll_path.exists():
            print(f"[WARN] {dll_name} bulunamadı: {dll_path}")
            return
        try:
            self.lib = ctypes.CDLL(str(dll_path))
            # Encrypt signature
            self.lib.crypto_aead_encrypt.restype  = ctypes.c_int
            self.lib.crypto_aead_encrypt.argtypes = [
                ctypes.POINTER(ctypes.c_ubyte),    # c      (out)
                ctypes.POINTER(ctypes.c_ulonglong),# clen   (out)
                ctypes.POINTER(ctypes.c_ubyte),    # m
                ctypes.c_ulonglong,                # mlen
                ctypes.POINTER(ctypes.c_ubyte),    # ad
                ctypes.c_ulonglong,                # adlen
                ctypes.POINTER(ctypes.c_ubyte),    # nsec (NULL)
                ctypes.POINTER(ctypes.c_ubyte),    # npub (nonce)
                ctypes.POINTER(ctypes.c_ubyte),    # k (key)
            ]
            # Decrypt signature
            self.lib.crypto_aead_decrypt.restype  = ctypes.c_int
            self.lib.crypto_aead_decrypt.argtypes = [
                ctypes.POINTER(ctypes.c_ubyte),    # m      (out)
                ctypes.POINTER(ctypes.c_ulonglong),# mlen   (out)
                ctypes.POINTER(ctypes.c_ubyte),    # nsec (NULL)
                ctypes.POINTER(ctypes.c_ubyte),    # c
                ctypes.c_ulonglong,                # clen
                ctypes.POINTER(ctypes.c_ubyte),    # ad
                ctypes.c_ulonglong,                # adlen
                ctypes.POINTER(ctypes.c_ubyte),    # npub (nonce)
                ctypes.POINTER(ctypes.c_ubyte),    # k (key)
            ]
            self.available = True
            print(f"[OK] {dll_name} yüklendi ({self.display_name})")
        except Exception as e:
            print(f"[ERR] {dll_name} yüklenemedi: {e}")

    # ── helpers ────────────────────────────────────────────────────────────────

    @staticmethod
    def _to_buf(data: bytes) -> ctypes.Array:
        return (ctypes.c_ubyte * len(data)).from_buffer_copy(data)

    @staticmethod
    def _null_ptr() -> ctypes.c_void_p:
        return ctypes.cast(None, ctypes.POINTER(ctypes.c_ubyte))

    # ── encrypt ────────────────────────────────────────────────────────────────

    def encrypt(self, key: bytes, nonce: bytes, plaintext: bytes, ad: bytes) -> tuple[bytes, bytes]:
        """Returns (ciphertext, tag)"""
        if not self.available:
            raise RuntimeError(f"{self.display_name} DLL mevcut değil")

        if len(key) != self.key_bytes:
            raise ValueError(f"Geçersiz anahtar uzunluğu: {len(key)}B (beklenen {self.key_bytes}B)")
        if len(nonce) != self.nonce_bytes:
            raise ValueError(f"Geçersiz nonce uzunluğu: {len(nonce)}B (beklenen {self.nonce_bytes}B)")

        m_buf     = self._to_buf(plaintext) if plaintext else (ctypes.c_ubyte * 0)()
        ad_buf    = self._to_buf(ad)        if ad        else (ctypes.c_ubyte * 0)()
        key_buf   = self._to_buf(key)
        nonce_buf = self._to_buf(nonce)
        nsec      = self._null_ptr()

        max_c = len(plaintext) + self.tag_bytes
        c_buf = (ctypes.c_ubyte * max_c)()
        clen  = ctypes.c_ulonglong(0)

        ret = self.lib.crypto_aead_encrypt(
            c_buf, ctypes.byref(clen),
            m_buf, len(plaintext),
            ad_buf, len(ad),
            nsec,
            nonce_buf,
            key_buf,
        )
        if ret != 0:
            raise RuntimeError(f"Şifreleme başarısız (kod {ret})")

        raw       = bytes(c_buf[:clen.value])
        ciphertext = raw[:len(plaintext)]
        tag        = raw[len(plaintext):]
        return ciphertext, tag

    # ── decrypt ────────────────────────────────────────────────────────────────

    def decrypt(self, key: bytes, nonce: bytes, ciphertext: bytes, tag: bytes, ad: bytes) -> bytes:
        """Returns plaintext or raises on auth failure"""
        if not self.available:
            raise RuntimeError(f"{self.display_name} DLL mevcut değil")

        if len(key) != self.key_bytes:
            raise ValueError(f"Geçersiz anahtar uzunluğu: {len(key)}B")
        if len(nonce) != self.nonce_bytes:
            raise ValueError(f"Geçersiz nonce uzunluğu: {len(nonce)}B")

        # NIST API: c = ciphertext || tag
        c_with_tag = ciphertext + tag
        c_buf      = self._to_buf(c_with_tag)
        ad_buf     = self._to_buf(ad)        if ad else (ctypes.c_ubyte * 0)()
        key_buf    = self._to_buf(key)
        nonce_buf  = self._to_buf(nonce)
        nsec       = self._null_ptr()

        max_m = len(ciphertext)
        m_buf = (ctypes.c_ubyte * max_m)() if max_m else (ctypes.c_ubyte * 0)()
        mlen  = ctypes.c_ulonglong(0)

        ret = self.lib.crypto_aead_decrypt(
            m_buf, ctypes.byref(mlen),
            nsec,
            c_buf, len(c_with_tag),
            ad_buf, len(ad) if ad else 0,
            nonce_buf,
            key_buf,
        )
        if ret != 0:
            raise ValueError("Kimlik doğrulama başarısız — tag uyuşmuyor")

        return bytes(m_buf[:mlen.value])


# ── Salsa20 stream cipher (DLL) ──────────────────────────────────────────────

class Salsa20Algorithm:
    """
    Salsa20 DLL sarmalayıcısı.
    DLL imzası: int s20_crypt(key, keylen_enum, nonce, stream_index, buf, buflen)
    128 veya 256-bit key, 64-bit nonce, tag yok.
    """
    S20_SUCCESS  = 0
    S20_KEYLEN_256 = 0
    S20_KEYLEN_128 = 1

    key_bytes    = 32   # varsayılan 256-bit; 16-byte da kabul edilir
    nonce_bytes  = 8
    tag_bytes    = 0
    display_name = "Salsa20"

    def __init__(self, dll_name: str):
        self.available = False
        self.lib       = None
        self._load(dll_name)

    def _load(self, dll_name: str):
        dll_path = BASE_DIR / dll_name
        if not dll_path.exists():
            print(f"[WARN] {dll_name} bulunamadı: {dll_path}")
            return
        try:
            self.lib = ctypes.CDLL(str(dll_path))
            self.lib.s20_crypt.restype  = ctypes.c_int
            self.lib.s20_crypt.argtypes = [
                ctypes.POINTER(ctypes.c_ubyte),  # key
                ctypes.c_int,                    # keylen enum
                ctypes.POINTER(ctypes.c_ubyte),  # nonce
                ctypes.c_uint32,                 # stream_index
                ctypes.POINTER(ctypes.c_ubyte),  # buf (in-place)
                ctypes.c_uint32,                 # buflen
            ]
            self.available = True
            print(f"[OK] {dll_name} yüklendi (Salsa20)")
        except Exception as e:
            print(f"[ERR] {dll_name} yüklenemedi: {e}")

    @staticmethod
    def _to_buf(data: bytes) -> ctypes.Array:
        return (ctypes.c_ubyte * len(data)).from_buffer_copy(data)

    def _resolve_key_enum(self, key: bytes) -> int:
        if len(key) == 32:
            return self.S20_KEYLEN_256
        if len(key) == 16:
            return self.S20_KEYLEN_128
        raise ValueError("Key 16 byte (128-bit) veya 32 byte (256-bit) olmalı")

    def crypt(self, key: bytes, nonce: bytes, data: bytes, stream_index: int = 0) -> bytes:
        if not self.available:
            raise RuntimeError("Salsa20 DLL mevcut değil")
        if len(nonce) != 8:
            raise ValueError("Nonce 8 byte (64-bit) olmalı")
        if not (0 <= stream_index <= 0xFFFFFFFF):
            raise ValueError("stream_index 0 ile 2^32-1 arasında olmalı")
        if len(data) > 0xFFFFFFFF:
            raise ValueError("Veri uzunluğu en fazla 2^32-1 byte olabilir")

        key_enum  = self._resolve_key_enum(key)
        key_buf   = self._to_buf(key)
        nonce_buf = self._to_buf(nonce)
        data_buf  = self._to_buf(data) if data else (ctypes.c_ubyte * 0)()

        ret = self.lib.s20_crypt(
            key_buf,
            key_enum,
            nonce_buf,
            ctypes.c_uint32(stream_index),
            data_buf,
            ctypes.c_uint32(len(data)),
        )
        if ret != self.S20_SUCCESS:
            raise RuntimeError(f"s20_crypt başarısız (kod {ret})")

        return bytes(data_buf[:len(data)])


# ── HC-128 stream cipher (DLL) ────────────────────────────────────────────────

class HC128Algorithm:
    """
    HC-128 stream cipher via hc128.dll.
    DLL signature: void hc128_encrypt(key, iv, in, out, len)
    128-bit key, 128-bit IV, no tag.
    """
    key_bytes    = 16
    nonce_bytes  = 16
    tag_bytes    = 0
    display_name = "HC-128"

    def __init__(self):
        self.available = False
        self.lib       = None
        self._load()

    def _load(self):
        dll_path = BASE_DIR / 'hc 128' / 'hc128.dll'
        if not dll_path.exists():
            print(f"[WARN] hc128.dll bulunamadı: {dll_path}")
            return
        try:
            self.lib = ctypes.CDLL(str(dll_path))
            self.lib.hc128_encrypt.restype  = None
            self.lib.hc128_encrypt.argtypes = [
                ctypes.POINTER(ctypes.c_uint8),  # key
                ctypes.POINTER(ctypes.c_uint8),  # iv
                ctypes.POINTER(ctypes.c_uint8),  # in
                ctypes.POINTER(ctypes.c_uint8),  # out
                ctypes.c_uint64,                 # len
            ]
            self.available = True
            print("[OK] hc128.dll yüklendi (HC-128)")
        except Exception as e:
            print(f"[ERR] hc128.dll yüklenemedi: {e}")

    def _crypt(self, key: bytes, iv: bytes, data: bytes) -> bytes:
        if not data:
            return b""
        key_buf = (ctypes.c_uint8 * 16).from_buffer_copy(key)
        iv_buf  = (ctypes.c_uint8 * 16).from_buffer_copy(iv)
        in_buf  = (ctypes.c_uint8 * len(data)).from_buffer_copy(data)
        out_buf = (ctypes.c_uint8 * len(data))()
        self.lib.hc128_encrypt(key_buf, iv_buf, in_buf, out_buf, len(data))
        return bytes(out_buf)

    def encrypt(self, key: bytes, nonce: bytes, plaintext: bytes, _ad: bytes) -> tuple[bytes, bytes]:
        if not self.available:
            raise RuntimeError("HC-128 DLL mevcut değil")
        if len(key) != self.key_bytes:
            raise ValueError(f"Geçersiz anahtar: {len(key)}B (beklenen 16B)")
        if len(nonce) != self.nonce_bytes:
            raise ValueError(f"Geçersiz IV: {len(nonce)}B (beklenen 16B)")
        return self._crypt(key, nonce, plaintext), b""

    def decrypt(self, key: bytes, nonce: bytes, ciphertext: bytes, _tag: bytes, _ad: bytes) -> bytes:
        if not self.available:
            raise RuntimeError("HC-128 DLL mevcut değil")
        if len(key) != self.key_bytes:
            raise ValueError(f"Geçersiz anahtar: {len(key)}B")
        if len(nonce) != self.nonce_bytes:
            raise ValueError(f"Geçersiz IV: {len(nonce)}B")
        return self._crypt(key, nonce, ciphertext)


# ── HC-256 stream cipher ──────────────────────────────────────────────────────

class HC256Algorithm:
    """
    HC-256 pure-Python stream cipher.
    256-bit key, 256-bit IV, no tag.
    """
    key_bytes    = 32
    nonce_bytes  = 32
    tag_bytes    = 0
    display_name = "HC-256"
    backend      = "Python"

    def __init__(self):
        self.available = _HC256_AVAILABLE

    def _crypt(self, key: bytes, iv: bytes, data: bytes) -> bytes:
        if not data:
            return b""
        return _HC256Class(key, iv).crypt(data)

    def encrypt(self, key: bytes, nonce: bytes, plaintext: bytes, _ad: bytes) -> tuple[bytes, bytes]:
        if not self.available:
            raise RuntimeError("HC-256 mevcut değil")
        if len(key) != self.key_bytes:
            raise ValueError(f"Geçersiz anahtar: {len(key)}B (beklenen 32B)")
        if len(nonce) != self.nonce_bytes:
            raise ValueError(f"Geçersiz IV: {len(nonce)}B (beklenen 32B)")
        return self._crypt(key, nonce, plaintext), b""

    def decrypt(self, key: bytes, nonce: bytes, ciphertext: bytes, _tag: bytes, _ad: bytes) -> bytes:
        if not self.available:
            raise RuntimeError("HC-256 mevcut değil")
        if len(key) != self.key_bytes:
            raise ValueError(f"Geçersiz anahtar: {len(key)}B")
        if len(nonce) != self.nonce_bytes:
            raise ValueError(f"Geçersiz IV: {len(nonce)}B")
        return self._crypt(key, nonce, ciphertext)


# ── RC4 stream cipher ─────────────────────────────────────────────────────────

class RC4Algorithm:
    """
    RC4 pure-Python stream cipher.
    Variable-length key (1-256 bytes), no IV, no tag.
    key_bytes=0 and nonce_bytes=0 signal handle_encrypt to skip size validation.
    """
    key_bytes    = 0   # variable — skip strict size check
    nonce_bytes  = 0   # no IV
    tag_bytes    = 0
    display_name = "RC4"
    backend      = "Python"

    def __init__(self):
        self.available = _RC4_AVAILABLE

    def _crypt(self, key: bytes, data: bytes) -> bytes:
        if not data:
            return b""
        S  = _RC4KSA(list(key))
        ks = _RC4PRGA(S)
        return bytes([b ^ next(ks) for b in data])

    def encrypt(self, key: bytes, nonce: bytes, plaintext: bytes, _ad: bytes) -> tuple[bytes, bytes]:
        if not self.available:
            raise RuntimeError("RC4 mevcut değil")
        if len(key) == 0:
            raise ValueError("RC4 key boş olamaz")
        return self._crypt(key, plaintext), b""

    def decrypt(self, key: bytes, nonce: bytes, ciphertext: bytes, _tag: bytes, _ad: bytes) -> bytes:
        if not self.available:
            raise RuntimeError("RC4 mevcut değil")
        if len(key) == 0:
            raise ValueError("RC4 key boş olamaz")
        return self._crypt(key, ciphertext)


# ── Rabbit stream cipher ──────────────────────────────────────────────────────

class RabbitAlgorithm:
    key_bytes   = 16
    nonce_bytes = 8   # 64-bit IV (optional — opsiyonel ama burada zorunlu tutuyoruz)
    tag_bytes   = 0
    display_name = "Rabbit"
    available   = _RABBIT_AVAILABLE

    @staticmethod
    def _crypt(key: bytes, data: bytes, iv: bytes) -> bytes:
        """Rabbit encrypt = decrypt (XOR keystream)"""
        if not data:
            return b""
        # rabbit_wrapper.py'den alınan byte-order düzeltme mantığı
        internal_key = key[::-1]
        internal_iv  = iv[::-1] if iv else b""
        cipher = _RabbitCipher(internal_key, internal_iv)
        num_blocks = (len(data) + 15) // 16
        raw_ks = cipher.crypt(b"\x00" * (num_blocks * 16))
        fixed_ks = bytearray()
        for i in range(0, len(raw_ks), 16):
            fixed_ks.extend(raw_ks[i:i + 16][::-1])
        return bytes(d ^ k for d, k in zip(data, fixed_ks))

    def encrypt(self, key: bytes, nonce: bytes, plaintext: bytes, _ad: bytes) -> tuple[bytes, bytes]:
        if not self.available:
            raise RuntimeError("Rabbit mevcut değil")
        if len(key) != self.key_bytes:
            raise ValueError(f"Geçersiz anahtar: {len(key)}B (beklenen 16B)")
        if nonce and len(nonce) != self.nonce_bytes:
            raise ValueError(f"Geçersiz IV: {len(nonce)}B (beklenen 8B)")
        return self._crypt(key, plaintext, nonce), b""

    def decrypt(self, key: bytes, nonce: bytes, ciphertext: bytes, _tag: bytes, _ad: bytes) -> bytes:
        if not self.available:
            raise RuntimeError("Rabbit mevcut değil")
        if len(key) != self.key_bytes:
            raise ValueError(f"Geçersiz anahtar: {len(key)}B (beklenen 16B)")
        if nonce and len(nonce) != self.nonce_bytes:
            raise ValueError(f"Geçersiz IV: {len(nonce)}B (beklenen 8B)")
        return self._crypt(key, ciphertext, nonce)


# ── A5/1 stream cipher ────────────────────────────────────────────────────────

class A51Algorithm:
    key_bytes    = 8
    nonce_bytes  = 3    # 22-bit frame number (3 bytes)
    tag_bytes    = 0
    display_name = "A5/1"
    available    = True
    backend      = "Python"

    LFSR_X_CONFIG = {"length": 19, "taps": [18, 17, 16, 13], "clockBitIndex": 8,  "outputBitIndex": 18}
    LFSR_Y_CONFIG = {"length": 22, "taps": [21, 20],          "clockBitIndex": 10, "outputBitIndex": 21}
    LFSR_Z_CONFIG = {"length": 23, "taps": [22, 21, 20, 7],   "clockBitIndex": 10, "outputBitIndex": 22}

    def _clock_lfsr(self, lfsr_array, config, external_input_bit=None):
        feedback_bit = 0
        for tap_index in config["taps"]:
            feedback_bit ^= lfsr_array[tap_index]
        if external_input_bit is not None:
            feedback_bit ^= external_input_bit
        for i in range(config["length"] - 1, 0, -1):
            lfsr_array[i] = lfsr_array[i - 1]
        lfsr_array[0] = feedback_bit
        return lfsr_array[config["outputBitIndex"]]

    def encrypt(self, key: bytes, nonce: bytes, plaintext: bytes, _ad: bytes = b"") -> tuple[bytes, bytes]:
        if len(key) != self.key_bytes:
            raise ValueError(f"Anahtar uzunluğu {self.key_bytes}B olmalı")
        
        # Convert key bytes to 64 individual bits
        key_bits = []
        for i in range(64):
            key_bits.append((key[i >> 3] >> (i & 7)) & 1)

        # Parse frame number from nonce
        frame_number = int.from_bytes(nonce[:3], 'little') & 0x3FFFFF if nonce else 0
        frame_bits = []
        for i in range(22):
            frame_bits.append((frame_number >> i) & 1)

        # Allocate registers
        lfsr_x = [0] * self.LFSR_X_CONFIG["length"]
        lfsr_y = [0] * self.LFSR_Y_CONFIG["length"]
        lfsr_z = [0] * self.LFSR_Z_CONFIG["length"]

        # Mix key
        for i in range(64):
            self._clock_lfsr(lfsr_x, self.LFSR_X_CONFIG, key_bits[i])
            self._clock_lfsr(lfsr_y, self.LFSR_Y_CONFIG, key_bits[i])
            self._clock_lfsr(lfsr_z, self.LFSR_Z_CONFIG, key_bits[i])

        # Mix frame bits
        for i in range(22):
            self._clock_lfsr(lfsr_x, self.LFSR_X_CONFIG, frame_bits[i])
            self._clock_lfsr(lfsr_y, self.LFSR_Y_CONFIG, frame_bits[i])
            self._clock_lfsr(lfsr_z, self.LFSR_Z_CONFIG, frame_bits[i])

        # Majority dummy clock
        for i in range(100):
            clock_bit_x = lfsr_x[self.LFSR_X_CONFIG["clockBitIndex"]]
            clock_bit_y = lfsr_y[self.LFSR_Y_CONFIG["clockBitIndex"]]
            clock_bit_z = lfsr_z[self.LFSR_Z_CONFIG["clockBitIndex"]]
            majority = 1 if (clock_bit_x + clock_bit_y + clock_bit_z >= 2) else 0
            if clock_bit_x == majority:
                self._clock_lfsr(lfsr_x, self.LFSR_X_CONFIG)
            if clock_bit_y == majority:
                self._clock_lfsr(lfsr_y, self.LFSR_Y_CONFIG)
            if clock_bit_z == majority:
                self._clock_lfsr(lfsr_z, self.LFSR_Z_CONFIG)

        # Generate keystream and encrypt
        ciphertext = bytearray(len(plaintext))
        for b in range(len(plaintext)):
            ks_byte = 0
            for j in range(8):
                clock_bit_x = lfsr_x[self.LFSR_X_CONFIG["clockBitIndex"]]
                clock_bit_y = lfsr_y[self.LFSR_Y_CONFIG["clockBitIndex"]]
                clock_bit_z = lfsr_z[self.LFSR_Z_CONFIG["clockBitIndex"]]
                majority = 1 if (clock_bit_x + clock_bit_y + clock_bit_z >= 2) else 0

                output_x = self._clock_lfsr(lfsr_x, self.LFSR_X_CONFIG) if clock_bit_x == majority else lfsr_x[self.LFSR_X_CONFIG["outputBitIndex"]]
                output_y = self._clock_lfsr(lfsr_y, self.LFSR_Y_CONFIG) if clock_bit_y == majority else lfsr_y[self.LFSR_Y_CONFIG["outputBitIndex"]]
                output_z = self._clock_lfsr(lfsr_z, self.LFSR_Z_CONFIG) if clock_bit_z == majority else lfsr_z[self.LFSR_Z_CONFIG["outputBitIndex"]]

                ks_bit = output_x ^ output_y ^ output_z
                ks_byte |= ks_bit << j

            ciphertext[b] = plaintext[b] ^ ks_byte

        return bytes(ciphertext), b""

    def decrypt(self, key: bytes, nonce: bytes, ciphertext: bytes, _tag: bytes = b"", _ad: bytes = b"") -> bytes:
        plaintext, _ = self.encrypt(key, nonce, ciphertext)
        return plaintext


# ── E0 (Bluetooth) stream cipher ──────────────────────────────────────────────

class E0Algorithm:
    key_bytes    = 16
    nonce_bytes  = 10  # 6 bytes addr + 4 bytes clk
    tag_bytes    = 0
    display_name = "E0"
    available    = True
    backend      = "Python"

    def __init__(self):
        self.fsm = self._create_transition_matrix()
        self.output = self._create_output_matrix()

    def _bit_get(self, x, i, n):
        return (x >> (n - i)) & 1

    def _t2(self, ct):
        return ((self._bit_get(ct, 2, 2) ^ self._bit_get(ct, 1, 2)) | (ct << 1)) & 3

    def _st_next(self, input_val, ct):
        yt = (self._bit_get(input_val, 1, 4) +
              self._bit_get(input_val, 2, 4) +
              self._bit_get(input_val, 3, 4) +
              self._bit_get(input_val, 4, 4))
        return (yt + ct) // 2

    def _ct_next(self, st, ct0, ct1):
        return st ^ ct1 ^ self._t2(ct0)

    def _set_next_states(self, matrix, state, prev_state):
        for i in range(16):
            c0 = prev_state >> 2
            c1 = state >> 2
            st = self._st_next(i, c1)
            ct_tmp = self._ct_next(st, c0, c1)
            next_state = ((ct_tmp << 2) | c1) & 15
            matrix[state][i] = next_state

    def _get_previous_state(self, matrix, state):
        for i in range(16):
            for j in range(16):
                if i != state and matrix[i][j] == state:
                    return i
        return -1

    def _create_transition_matrix(self):
        matrix = [[-1] * 16 for _ in range(16)]
        self._set_next_states(matrix, 0, 0)
        c = 0
        while c != 15:
            for i in range(1, 16):
                if matrix[i][0] == -1:
                    prev_state = self._get_previous_state(matrix, i)
                    if prev_state != -1:
                        self._set_next_states(matrix, i, prev_state)
                        c += 1
        return matrix

    def _create_output_matrix(self):
        matrix = [[0] * 16 for _ in range(16)]
        for i in range(16):
            for j in range(16):
                matrix[i][j] = (self._bit_get(j, 1, 4) ^
                                self._bit_get(j, 2, 4) ^
                                self._bit_get(j, 3, 4) ^
                                self._bit_get(j, 4, 4) ^
                                self._bit_get(i, 2, 4))
        return matrix

    def _build_mask(self, size):
        mask = 1
        for _ in range(size - 1):
            mask = (mask << 1) | 1
        return mask

    def _shift_register(self, reg, a, b, c, d):
        lsb = (((reg["r"] >> (a - 1)) ^
                (reg["r"] >> (b - 1)) ^
                (reg["r"] >> (c - 1)) ^
                (reg["r"] >> (d - 1))) & 1)
        reg["r"] = (((reg["r"] << 1) & self._build_mask(reg["size"])) | lsb)

    def _get_output_bit(self, r1, r2, r3, r4):
        return int(((r1["r"] >> 23) & 1) |
                   (((r2["r"] >> 22) & 1) << 1) |
                   (((r3["r"] >> 29) & 1) << 2) |
                   (((r4["r"] >> 28) & 1) << 3))

    def _e0_shift(self, k):
        self._shift_register(k["r1"], 25, 20, 12, 8)
        self._shift_register(k["r2"], 31, 24, 16, 12)
        self._shift_register(k["r3"], 33, 28, 24, 4)
        self._shift_register(k["r4"], 39, 36, 28, 4)

        reg_output = self._get_output_bit(k["r1"], k["r2"], k["r3"], k["r4"])
        prev_state = k["state"]
        k["state"] = self.fsm[prev_state][reg_output]
        k["regOutput"] = reg_output
        k["key"] = self.output[prev_state][reg_output] & 1
        return k["key"]

    def _e0_init(self, kc, addr, clk):
        k = {
            "r1": {"r": 0, "size": 25},
            "r2": {"r": 0, "size": 31},
            "r3": {"r": 0, "size": 33},
            "r4": {"r": 0, "size": 39},
            "state": 0,
            "regOutput": 0,
            "key": 0,
        }

        input_signals = [
            (int(clk[3] & 1) |
             (int(kc[0]) << 1) |
             (int(kc[4]) << 9) |
             (int(kc[8]) << 17) |
             (int(kc[12]) << 25) |
             (int(clk[1]) << 33) |
             (int(addr[2]) << 41)),

            (1 |
             (int(clk[0]) << 3) |
             (int(kc[1]) << 7) |
             (int(kc[5]) << 15) |
             (int(kc[9]) << 23) |
             (int(kc[13]) << 31) |
             (int(addr[0]) << 39) |
             (int(addr[3]) << 47)),

            (int((clk[3] >> 1) & 1) |
             (int(kc[2]) << 1) |
             (int(kc[6]) << 9) |
             (int(kc[10]) << 17) |
             (int(kc[14]) << 25) |
             (int(clk[2]) << 33) |
             (int(addr[4]) << 41)),

            (7 |
             (int((clk[0] >> 4) & 15) << 3) |
             (int(kc[3]) << 7) |
             (int(kc[7]) << 15) |
             (int(kc[11]) << 23) |
             (int(kc[15]) << 31) |
             (int(addr[1]) << 39) |
             (int(addr[5]) << 47)),
        ]

        sv_state = 0
        z_idx = 0
        z = bytearray(32)

        for i in range(240):
            if i < 39:
                k["state"] = 0
            elif i == 238:
                sv_state = k["state"]

            self._e0_shift(k)

            if i < 25 and (k["r1"]["r"] & 1) == 1:
                k["r1"]["r"] -= 1
            if i < 31 and (k["r2"]["r"] & 1) == 1:
                k["r2"]["r"] -= 1
            if i < 33 and (k["r3"]["r"] & 1) == 1:
                k["r3"]["r"] -= 1
            if i < 39 and (k["r4"]["r"] & 1) == 1:
                k["r4"]["r"] -= 1

            k["r1"]["r"] ^= (input_signals[0] & 1)
            k["r2"]["r"] ^= (input_signals[1] & 1)
            k["r3"]["r"] ^= (input_signals[2] & 1)
            k["r4"]["r"] ^= (input_signals[3] & 1)

            for j in range(4):
                input_signals[j] >>= 1

            if i >= 111:
                z[z_idx // 8] >>= 1
                z[z_idx // 8] |= (k["key"] << 7)
                z_idx += 1

        k["r1"]["r"] = (int(z[0]) |
                       (int(z[4]) << 8) |
                       (int(z[8]) << 16) |
                       ((int(z[12]) & 1) << 24))
        k["r2"]["r"] = (int(z[1]) |
                       (int(z[5]) << 8) |
                       (int(z[9]) << 16) |
                       (((int(z[12]) >> 1) & 1) << 24))
        k["r3"]["r"] = (int(z[2]) |
                       (int(z[6]) << 8) |
                       (int(z[10]) << 16) |
                       (int(z[13]) << 24) |
                       ((int(z[15]) & 1) << 32))
        k["r4"]["r"] = (int(z[3]) |
                       (int(z[7]) << 8) |
                       (int(z[11]) << 16) |
                       (int(z[14]) << 24) |
                       (((int(z[15]) >> 1) & 1) << 32))

        k["regOutput"] = self._get_output_bit(k["r1"], k["r2"], k["r3"], k["r4"])
        k["key"] = self.output[k["state"]][k["regOutput"]] & 1
        k["state"] = self.fsm[sv_state][k["regOutput"]]

        return k

    def encrypt(self, key: bytes, nonce: bytes, plaintext: bytes, _ad: bytes = b"") -> tuple[bytes, bytes]:
        nonce_pad = nonce + b"\x00" * (10 - len(nonce)) if len(nonce) < 10 else nonce[:10]
        addr = nonce_pad[:6]
        clk = nonce_pad[6:10]

        k = self._e0_init(key, addr, clk)
        ciphertext = bytearray(len(plaintext))
        for i in range(len(plaintext)):
            byte_val = 0
            for b in range(8):
                byte_val |= (k["key"] & 1) << b
                self._e0_shift(k)
            ciphertext[i] = plaintext[i] ^ byte_val

        return bytes(ciphertext), b""

    def decrypt(self, key: bytes, nonce: bytes, ciphertext: bytes, _tag: bytes = b"", _ad: bytes = b"") -> bytes:
        plaintext, _ = self.encrypt(key, nonce, ciphertext)
        return plaintext


# ── Trivium stream cipher ─────────────────────────────────────────────────────

class TriviumAlgorithm:
    key_bytes    = 10
    nonce_bytes  = 10
    tag_bytes    = 0
    display_name = "Trivium"
    available    = True
    backend      = "Python"

    def encrypt(self, key: bytes, nonce: bytes, plaintext: bytes, _ad: bytes = b"") -> tuple[bytes, bytes]:
        if len(key) != self.key_bytes:
            raise ValueError(f"Anahtar uzunluğu {self.key_bytes}B olmalı")
        if len(nonce) != self.nonce_bytes:
            raise ValueError(f"Nonce uzunluğu {self.nonce_bytes}B olmalı")

        s = [0] * 288
        for i in range(10):
            for j in range(8):
                s[i * 8 + j] = (key[9 - i] >> (7 - j)) & 1
        for i in range(10):
            for j in range(8):
                s[93 + i * 8 + j] = (nonce[9 - i] >> (7 - j)) & 1

        s[285] = 1
        s[286] = 1
        s[287] = 1

        for step in range(1152):
            t1 = s[65] ^ s[92]
            t2 = s[161] ^ s[176]
            t3 = s[242] ^ s[287]

            updated_t1 = t1 ^ (s[90] & s[91]) ^ s[170]
            updated_t2 = t2 ^ (s[174] & s[175]) ^ s[263]
            updated_t3 = t3 ^ (s[285] & s[286]) ^ s[68]

            s[178:288] = s[177:287]
            s[177] = updated_t2
            s[94:177] = s[93:176]
            s[93] = updated_t1
            s[1:93] = s[0:92]
            s[0] = updated_t3

        ciphertext = bytearray(len(plaintext))
        for byte_idx in range(len(plaintext)):
            ks_byte = 0
            for bit in range(8):
                t1 = s[65] ^ s[92]
                t2 = s[161] ^ s[176]
                t3 = s[242] ^ s[287]

                z = t1 ^ t2 ^ t3
                ks_byte |= (z << bit)

                updated_t1 = t1 ^ (s[90] & s[91]) ^ s[170]
                updated_t2 = t2 ^ (s[174] & s[175]) ^ s[263]
                updated_t3 = t3 ^ (s[285] & s[286]) ^ s[68]

                s[178:288] = s[177:287]
                s[177] = updated_t2
                s[94:177] = s[93:176]
                s[93] = updated_t1
                s[1:93] = s[0:92]
                s[0] = updated_t3

            ciphertext[byte_idx] = plaintext[byte_idx] ^ ks_byte

        return bytes(ciphertext), b""

    def decrypt(self, key: bytes, nonce: bytes, ciphertext: bytes, _tag: bytes = b"", _ad: bytes = b"") -> bytes:
        plaintext, _ = self.encrypt(key, nonce, ciphertext)
        return plaintext


# ── Mickey 2.0 stream cipher ──────────────────────────────────────────────────

class MickeyAlgorithm:
    key_bytes    = 10   # 80-bit key
    nonce_bytes  = 5    # 40-bit IV default, but can be up to 10 bytes
    tag_bytes    = 0
    display_name = "Mickey 2.0"
    available    = True
    backend      = "Python"

    def _xorr(self, a, b):
        return 0 if a == b else 1

    def _andd(self, a, b):
        return 1 if a == 1 and b == 1 else 0

    def _clock_r(self, r, input_bit_r, control_bit_r):
        tap = [
            0,  1,  3,  4,  5,  6,  9,  12, 13, 16, 19, 20, 21, 22, 25, 28, 37, 38, 41, 42,
            45, 46, 50, 52, 54, 56, 58, 60, 61, 63, 64, 65, 66, 67, 71, 72, 79, 80, 81, 82,
            87, 88, 89, 90, 91, 92, 94, 95, 96, 97,
        ]
        r_clocked = [0] * 100
        feedback_bit = self._xorr(r[99], input_bit_r)
        k = 0
        tap_len = len(tap)

        for i in range(100):
            if i == 0:
                r_clocked[i] = 0
            else:
                r_clocked[i] = r[i - 1]
            if k < tap_len and i == tap[k]:
                r_clocked[i] = self._xorr(r_clocked[i], feedback_bit)
                k += 1
            if control_bit_r == 1:
                r_clocked[i] = self._xorr(r_clocked[i], r[i])
        for i in range(100):
            r[i] = r_clocked[i]

    def _clock_s(self, s, input_bit_s, control_bit_s):
        comp0 = [
            0, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 1, 1, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1,
            1, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1,
            1, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 0,
            1, 0, 0, 0, 0, 0, 0, 1, 1, 0,
        ]
        comp1 = [
            0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0,
            1, 1, 1, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 0,
            0, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 0,
            0, 0, 1, 0, 0, 1, 1, 0, 0, 0,
        ]
        fb0 = [
            1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0,
            0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1, 1, 1,
            0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 0, 1, 1, 0, 1, 1, 1, 0, 0,
            1, 1, 1, 0, 0, 1, 1, 0, 0, 0,
        ]
        fb1 = [
            1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0,
            1, 0, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1,
            0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0,
            0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
        ]

        s_i = [0] * 100
        s_clocked = [0] * 100
        feedback_bit = self._xorr(s[99], input_bit_s)

        s_i[0] = 0
        s_i[99] = s[98]
        for i in range(1, 99):
            s_i[i] = self._xorr(s[i - 1], self._andd(self._xorr(s[i], comp0[i]), self._xorr(s[i + 1], comp1[i])))

        if control_bit_s == 0:
            for i in range(100):
                s_clocked[i] = self._xorr(s_i[i], self._andd(fb0[i], feedback_bit))
        else:
            for i in range(100):
                s_clocked[i] = self._xorr(s_i[i], self._andd(fb1[i], feedback_bit))
        for i in range(100):
            s[i] = s_clocked[i]

    def _clock_kg(self, r, s, mixing, input_bit):
        control_bit_r = self._xorr(s[34], r[67])
        control_bit_s = self._xorr(s[67], r[33])
        input_bit_r = self._xorr(input_bit, s[50]) if mixing == 1 else input_bit
        input_bit_s = input_bit
        self._clock_r(r, input_bit_r, control_bit_r)
        self._clock_s(s, input_bit_s, control_bit_s)

    def encrypt(self, key: bytes, nonce: bytes, plaintext: bytes, _ad: bytes = b"") -> tuple[bytes, bytes]:
        if len(key) != self.key_bytes:
            raise ValueError(f"Anahtar uzunluğu {self.key_bytes}B olmalı")
        if not (1 <= len(nonce) <= 10):
            raise ValueError("Nonce (IV) uzunluğu 1B ile 10B arasında olmalı")

        key_bits = [0] * 80
        for i in range(80):
            key_bits[i] = (key[i // 8] >> (7 - (i % 8))) & 1

        iv_bit_count = len(nonce) * 8
        iv_bits = [0] * iv_bit_count
        for i in range(iv_bit_count):
            iv_bits[i] = (nonce[i // 8] >> (7 - (i % 8))) & 1

        r = [0] * 100
        s = [0] * 100

        for i in range(iv_bit_count):
            self._clock_kg(r, s, 1, iv_bits[i])
        for i in range(80):
            self._clock_kg(r, s, 1, key_bits[i])
        for i in range(100):
            self._clock_kg(r, s, 1, 0)

        ciphertext = bytearray(len(plaintext))
        for b in range(len(plaintext)):
            ks_byte = 0
            for bit in range(8):
                zb = self._xorr(r[0], s[0])
                ks_byte = (ks_byte << 1) | (zb & 1)
                self._clock_kg(r, s, 0, 0)
            ciphertext[b] = plaintext[b] ^ ks_byte

        return bytes(ciphertext), b""

    def decrypt(self, key: bytes, nonce: bytes, ciphertext: bytes, _tag: bytes = b"", _ad: bytes = b"") -> bytes:
        plaintext, _ = self.encrypt(key, nonce, ciphertext)
        return plaintext


# ── Grain-Stream stream cipher ────────────────────────────────────────────────

class GrainStreamAlgorithm:
    key_bytes    = 10   # 80-bit key
    nonce_bytes  = 8    # 64-bit IV
    tag_bytes    = 0
    display_name = "Grain-Stream"
    available    = True
    backend      = "Python"

    def _grain_keystream(self, state):
        lfsr = state["LFSR"]
        nfsr = state["NFSR"]

        def N(i):
            return nfsr[80 - i]
        def L(i):
            return lfsr[80 - i]

        x0 = lfsr[3]
        x1 = lfsr[25]
        x2 = lfsr[46]
        x3 = lfsr[64]
        x4 = nfsr[63]

        outbit = (N(79) ^ N(78) ^ N(76) ^ N(70) ^ N(49) ^ N(37) ^ N(24) ^ x1 ^ x4 ^
                  (x0 & x3) ^ (x2 & x3) ^ (x3 & x4) ^ (x0 & x1 & x2) ^ (x0 & x2 & x3) ^
                  (x0 & x2 & x4) ^ (x1 & x2 & x4) ^ (x2 & x3 & x4)) & 1

        nbit = (L(80) ^ N(18) ^ N(20) ^ N(28) ^ N(35) ^ N(43) ^ N(47) ^ N(52) ^ N(59) ^ N(66) ^ N(71) ^ N(80) ^
                (N(17) & N(20)) ^ (N(43) & N(47)) ^ (N(65) & N(71)) ^ (N(20) & N(28) & N(35)) ^
                (N(47) & N(52) & N(59)) ^ (N(17) & N(35) & N(52) & N(71)) ^
                (N(20) & N(28) & N(43) & N(47)) ^ (N(17) & N(20) & N(59) & N(65)) ^
                (N(17) & N(20) & N(28) & N(35) & N(43)) ^ (N(47) & N(52) & N(59) & N(65) & N(71)) ^
                (N(28) & N(35) & N(43) & N(47) & N(52) & N(59))) & 1

        lbit = (L(18) ^ L(29) ^ L(42) ^ L(57) ^ L(67) ^ L(80)) & 1

        for i in range(1, 80):
            nfsr[i - 1] = nfsr[i]
            lfsr[i - 1] = lfsr[i]

        nfsr[79] = nbit
        lfsr[79] = lbit

        return outbit

    def encrypt(self, key: bytes, nonce: bytes, plaintext: bytes, _ad: bytes = b"") -> tuple[bytes, bytes]:
        if len(key) != self.key_bytes:
            raise ValueError(f"Anahtar uzunluğu {self.key_bytes}B olmalı")
        if len(nonce) != self.nonce_bytes:
            raise ValueError(f"IV (nonce) uzunluğu {self.nonce_bytes}B olmalı")

        state = {
            "LFSR": [0] * 80,
            "NFSR": [0] * 80,
        }

        for i in range(8):
            for j in range(8):
                state["NFSR"][i * 8 + j] = (key[i] >> j) & 1
                state["LFSR"][i * 8 + j] = (nonce[i] >> j) & 1
        for i in range(8, 10):
            for j in range(8):
                state["NFSR"][i * 8 + j] = (key[i] >> j) & 1
                state["LFSR"][i * 8 + j] = 1

        for _ in range(160):
            outbit = self._grain_keystream(state)
            state["LFSR"][79] ^= outbit
            state["NFSR"][79] ^= outbit

        ciphertext = bytearray(len(plaintext))
        for i in range(len(plaintext)):
            ks_byte = 0
            for j in range(8):
                ks_byte |= (self._grain_keystream(state) << j)
            ciphertext[i] = plaintext[i] ^ ks_byte

        return bytes(ciphertext), b""

    def decrypt(self, key: bytes, nonce: bytes, ciphertext: bytes, _tag: bytes = b"", _ad: bytes = b"") -> bytes:
        plaintext, _ = self.encrypt(key, nonce, ciphertext)
        return plaintext


# ── TinyJAMBU AEAD ────────────────────────────────────────────────────────────

import struct

class TinyJambuAlgorithm:
    key_bytes    = 16   # Supports 16, 24, 32 based on key size
    nonce_bytes  = 12   # 96-bit IV
    tag_bytes    = 8    # 64-bit tag
    display_name = "TinyJAMBU"
    available    = True
    backend      = "Python"

    def _get_params(self, key_len):
        if key_len == 16:
            return 1024, 4
        elif key_len == 24:
            return 1152, 6
        elif key_len == 32:
            return 1280, 8
        else:
            raise ValueError(f"Geçersiz TinyJAMBU anahtar uzunluğu: {key_len}B")

    def _state_update(self, state, key_words, steps, key_words_len):
        for i in range(steps // 32):
            t1 = ((state[1] >> 15) | (state[2] << 17)) & 0xFFFFFFFF
            t2 = ((state[2] >> 6)  | (state[3] << 26)) & 0xFFFFFFFF
            t3 = ((state[2] >> 21) | (state[3] << 11)) & 0xFFFFFFFF
            t4 = ((state[2] >> 27) | (state[3] << 5))  & 0xFFFFFFFF
            
            not_t2_t3 = (~(t2 & t3)) & 0xFFFFFFFF
            key_word = key_words[i % key_words_len]
            feedback = (state[0] ^ t1 ^ not_t2_t3 ^ t4 ^ key_word) & 0xFFFFFFFF
            
            state[0] = state[1]
            state[1] = state[2]
            state[2] = state[3]
            state[3] = feedback

    def _initialization(self, key_words, iv_words, key_words_len, nround2):
        state = [0, 0, 0, 0]
        self._state_update(state, key_words, nround2, key_words_len)
        for i in range(3):
            state[1] ^= 0x10  # FrameBitsIV
            self._state_update(state, key_words, 640, key_words_len)
            state[3] ^= iv_words[i]
        return state

    def _process_ad(self, key_words, ad, state, key_words_len):
        ad_len = len(ad)
        ad_words_count = ad_len // 4
        
        for i in range(ad_words_count):
            state[1] ^= 0x30  # FrameBitsAD
            self._state_update(state, key_words, 640, key_words_len)
            word = struct.unpack("<I", ad[i*4 : i*4 + 4])[0]
            state[3] ^= word

        rem = ad_len & 3
        if rem > 0:
            state[1] ^= 0x30  # FrameBitsAD
            self._state_update(state, key_words, 640, key_words_len)
            rem_bytes = ad[ad_words_count * 4 :]
            rem_val = 0
            for j in range(rem):
                rem_val |= (rem_bytes[j] << (8 * j))
            state[3] ^= rem_val
            state[1] ^= rem

    def encrypt(self, key: bytes, nonce: bytes, plaintext: bytes, ad: bytes = b"") -> tuple[bytes, bytes]:
        key_len = len(key)
        nround2, key_words_len = self._get_params(key_len)

        if len(nonce) != self.nonce_bytes:
            raise ValueError(f"Nonce {self.nonce_bytes}B olmalı")

        key_words = list(struct.unpack(f"<{key_len//4}I", key))
        iv_words = list(struct.unpack("<3I", nonce))

        state = self._initialization(key_words, iv_words, key_words_len, nround2)
        self._process_ad(key_words, ad, state, key_words_len)

        ciphertext = bytearray()
        m_len = len(plaintext)
        m_words_count = m_len // 4

        for i in range(m_words_count):
            state[1] ^= 0x50  # FrameBitsPC
            self._state_update(state, key_words, nround2, key_words_len)
            m_word = struct.unpack("<I", plaintext[i*4 : i*4 + 4])[0]
            state[3] ^= m_word
            c_word = state[2] ^ m_word
            ciphertext.extend(struct.pack("<I", c_word))

        rem = m_len & 3
        if rem > 0:
            state[1] ^= 0x50  # FrameBitsPC
            self._state_update(state, key_words, nround2, key_words_len)
            rem_bytes = plaintext[m_words_count * 4 :]
            for j in range(rem):
                state_byte = (state[2] >> (8 * j)) & 0xFF
                m_byte = rem_bytes[j]
                c_byte = state_byte ^ m_byte
                ciphertext.append(c_byte)
                state[3] ^= (m_byte << (8 * j))
            state[1] ^= rem

        mac = bytearray(8)
        state[1] ^= 0x70  # FrameBitsFinalization
        self._state_update(state, key_words, nround2, key_words_len)
        mac[0:4] = struct.pack("<I", state[2])

        state[1] ^= 0x70  # FrameBitsFinalization
        self._state_update(state, key_words, 640, key_words_len)
        mac[4:8] = struct.pack("<I", state[2])

        return bytes(ciphertext), bytes(mac)

    def decrypt(self, key: bytes, nonce: bytes, ciphertext: bytes, tag: bytes, ad: bytes = b"") -> bytes:
        key_len = len(key)
        nround2, key_words_len = self._get_params(key_len)

        if len(nonce) != self.nonce_bytes:
            raise ValueError(f"Nonce {self.nonce_bytes}B olmalı")
        if len(tag) != self.tag_bytes:
            raise ValueError(f"Tag {self.tag_bytes}B olmalı")

        key_words = list(struct.unpack(f"<{key_len//4}I", key))
        iv_words = list(struct.unpack("<3I", nonce))

        state = self._initialization(key_words, iv_words, key_words_len, nround2)
        self._process_ad(key_words, ad, state, key_words_len)

        plaintext = bytearray()
        c_len = len(ciphertext)
        c_words_count = c_len // 4

        for i in range(c_words_count):
            state[1] ^= 0x50  # FrameBitsPC
            self._state_update(state, key_words, nround2, key_words_len)
            c_word = struct.unpack("<I", ciphertext[i*4 : i*4 + 4])[0]
            m_word = state[2] ^ c_word
            state[3] ^= m_word
            plaintext.extend(struct.pack("<I", m_word))

        rem = c_len & 3
        if rem > 0:
            state[1] ^= 0x50  # FrameBitsPC
            self._state_update(state, key_words, nround2, key_words_len)
            rem_bytes = ciphertext[c_words_count * 4 :]
            for j in range(rem):
                state_byte = (state[2] >> (8 * j)) & 0xFF
                c_byte = rem_bytes[j]
                m_byte = c_byte ^ state_byte
                plaintext.append(m_byte)
                state[3] ^= (m_byte << (8 * j))
            state[1] ^= rem

        mac = bytearray(8)
        state[1] ^= 0x70  # FrameBitsFinalization
        self._state_update(state, key_words, nround2, key_words_len)
        mac[0:4] = struct.pack("<I", state[2])

        state[1] ^= 0x70  # FrameBitsFinalization
        self._state_update(state, key_words, 640, key_words_len)
        mac[4:8] = struct.pack("<I", state[2])

        if bytes(mac) != tag:
            raise ValueError("Kimlik doğrulama başarısız — tag uyuşmuyor")

        return bytes(plaintext)


# ── Romulus-N AEAD ────────────────────────────────────────────────────────────

class RomulusAlgorithm:
    key_bytes    = 16
    nonce_bytes  = 16
    tag_bytes    = 16
    display_name = "Romulus-N"
    available    = True
    backend      = "Python"

    # Skinny-128-384 implementation details
    _skinny_sbox = [
        0x65, 0x76, 0x5A, 0x19, 0xDE, 0x77, 0x93, 0x3F, 0xF8, 0x84, 0x13, 0x3C, 0x27, 0x1E, 0x21, 0x2E,
        0x03, 0xD2, 0x24, 0x4D, 0xD1, 0xA4, 0xD8, 0xD0, 0xEF, 0x4A, 0xC3, 0x6E, 0x8A, 0xC0, 0x86, 0xE1,
        0x56, 0xD7, 0xE7, 0xE9, 0xCC, 0xF9, 0xFB, 0x6A, 0xE8, 0xBF, 0x9E, 0x8E, 0xEA, 0xD9, 0xE2, 0xFA,
        0x6B, 0x9B, 0x32, 0xD3, 0xB6, 0xD6, 0xD5, 0xF1, 0x1C, 0xA6, 0xE3, 0xB8, 0x95, 0x16, 0xC4, 0xE0,
        0x83, 0x8B, 0x80, 0xDC, 0x89, 0x82, 0xC1, 0x17, 0x47, 0x6D, 0x60, 0x92, 0xE6, 0xDF, 0x62, 0x97,
        0xF0, 0xC6, 0xC5, 0x38, 0x3B, 0x0D, 0x22, 0x1F, 0x63, 0x5D, 0xD4, 0xC7, 0xA2, 0xA1, 0x7E, 0x5C,
        0x54, 0xF5, 0x07, 0x55, 0x9C, 0xEE, 0xAB, 0xD7, 0xAA, 0x51, 0x53, 0xB3, 0x52, 0x64, 0x7B, 0x7C,
        0x2B, 0xC9, 0xC8, 0xB9, 0x79, 0x67, 0x4E, 0xB0, 0xAD, 0x40, 0x8D, 0xA7, 0xE4, 0x69, 0x15, 0x49,
        0x39, 0x4B, 0x45, 0xF6, 0x30, 0x25, 0xC2, 0x1D, 0x09, 0x0A, 0xFE, 0x3E, 0x62, 0x9F, 0x0B, 0x7A,
        0xED, 0xFD, 0x1A, 0xF7, 0xAC, 0x72, 0xF3, 0x29, 0x5E, 0xD0, 0x05, 0x23, 0x5F, 0x35, 0x14, 0x37,
        0x1B, 0x4C, 0xA3, 0xEB, 0x11, 0x01, 0x78, 0x61, 0xBF, 0x66, 0x8F, 0x85, 0x7D, 0x00, 0x2A, 0x43,
        0xA9, 0x7F, 0x58, 0x5B, 0x50, 0x3A, 0x33, 0x06, 0x73, 0x6c, 0xB1, 0x08, 0x9D, 0x0C, 0x81, 0x3D,
        0xCB, 0xCD, 0x6F, 0xEF, 0xB5, 0x94, 0x04, 0xB4, 0xB2, 0xD1, 0xA8, 0x96, 0x4F, 0x90, 0x91, 0xA0,
        0x36, 0xDB, 0x34, 0xE5, 0x70, 0x26, 0x75, 0x74, 0x88, 0x2D, 0x59, 0x68, 0x12, 0x18, 0x10, 0x02,
        0xA5, 0x57, 0x8C, 0x17, 0xC6, 0x68, 0x71, 0x0B, 0x89, 0xD2, 0xEF, 0xDE, 0xF2, 0xF4, 0xBC, 0x88,
        0x2F, 0x8E, 0xAB, 0x11, 0xD3, 0x9A, 0x46, 0x48, 0x2C, 0x8C, 0x20, 0x57, 0xD2, 0x5B, 0x58, 0x44
    ]

    def _sbox_lookup(self, x):
        return self._skinny_sbox[x & 0xFF]

    def _skinny_128_384_encrypt(self, state_bytes, tweakey_bytes):
        state = list(state_bytes)
        t = [list(tweakey_bytes[0:16]), list(tweakey_bytes[16:32]), list(tweakey_bytes[32:48])]

        rc = [
            0x01, 0x03, 0x07, 0x0F, 0x1F, 0x3F, 0x7E, 0x7D, 0x7B, 0x77, 0x6F, 0x5F, 0x3E, 0x7C, 0x79, 0x73,
            0x67, 0x4F, 0x1E, 0x3D, 0x7A, 0x75, 0x6B, 0x57, 0x2F, 0x5E, 0x3C, 0x78, 0x71, 0x63, 0x47, 0x0F,
            0x1F, 0x3F, 0x7E, 0x7D, 0x7B, 0x77, 0x6F, 0x5F, 0x3E, 0x7C, 0x79, 0x73, 0x67, 0x4F, 0x1E, 0x3D,
            0x7A, 0x75, 0x6B, 0x57, 0x2F, 0x5E, 0x3C, 0x78
        ]

        p_t = [9, 15, 8, 13, 10, 14, 12, 11, 0, 1, 2, 3, 4, 5, 6, 7]
        p_s = [0, 1, 2, 3, 5, 6, 7, 4, 10, 11, 8, 9, 15, 12, 13, 14]

        for round_idx in range(56):
            for i in range(16):
                state[i] = self._sbox_lookup(state[i])

            c0 = rc[round_idx] & 0xF
            c1 = (rc[round_idx] >> 4) & 0x3
            c2 = 0x2
            state[0] ^= c0
            state[4] ^= c1
            state[8] ^= c2

            for i in range(8):
                state[i] ^= t[0][i] ^ t[1][i] ^ t[2][i]

            for k in range(3):
                t_new = [0] * 16
                for i in range(16):
                    t_new[i] = t[k][p_t[i]]
                t[k] = t_new

            for i in range(16):
                val2 = t[1][i]
                bit7 = (val2 >> 7) & 1
                bit5 = (val2 >> 5) & 1
                t[1][i] = ((val2 << 1) & 0xFF) ^ bit7 ^ bit5

                val3 = t[2][i]
                bit0 = val3 & 1
                t[2][i] = (val3 >> 1) ^ (bit0 << 7) ^ (bit0 << 1)

            state_new = [0] * 16
            for i in range(16):
                state_new[i] = state[p_s[i]]
            state = state_new

            for i in range(4):
                state[i+12] ^= state[i+8]
                state[i+8] ^= state[i+4]
                state[i+4] ^= state[i]
                
                tmp = state[i+12]
                state[i+12] = state[i+8]
                state[i+8] = state[i+4]
                state[i+4] = state[i] ^ tmp
                state[i] = tmp

        return bytes(state)

    def _lfsr_double(self, cnt):
        c = list(cnt)
        fb = c[6] >> 7
        carry = 0
        for i in range(7):
            next_carry = c[i] >> 7
            c[i] = ((c[i] << 1) & 0xFF) | carry
            carry = next_carry
        
        if fb:
            c[0] ^= 0x95
        return bytes(c)

    def encrypt(self, key: bytes, nonce: bytes, plaintext: bytes, ad: bytes = b"") -> tuple[bytes, bytes]:
        if len(key) != self.key_bytes:
            raise ValueError(f"Romulus-N key size must be {self.key_bytes} bytes")
        if len(nonce) != self.nonce_bytes:
            raise ValueError(f"Romulus-N nonce size must be {self.nonce_bytes} bytes")

        tk1 = nonce
        tk2 = key
        
        cnt = b"\x01" + b"\x00" * 6
        
        padded_ad = ad
        if len(padded_ad) == 0:
            padded_ad = b"\x00" * 16
        elif len(padded_ad) % 16 != 0:
            padded_ad += b"\x80" + b"\x00" * (15 - (len(padded_ad) % 16))

        padded_m = plaintext
        if len(padded_m) % 16 != 0 or len(padded_m) == 0:
            padded_m += b"\x80" + b"\x00" * (15 - (len(padded_m) % 16))

        s = b"\x00" * 16
        ad_blocks = len(padded_ad) // 16
        for i in range(ad_blocks):
            cnt = self._lfsr_double(cnt)
            flag = 0x08 if i == ad_blocks - 1 else 0x00
            tk3 = cnt + bytes([flag]) + b"\x00" * 8
            tweakey = tk1 + tk2 + tk3
            
            blk = padded_ad[i*16 : i*16 + 16]
            s = self._skinny_128_384_encrypt(bytes(x ^ y for x, y in zip(s, blk)), tweakey)

        ciphertext = bytearray()
        m_blocks = len(padded_m) // 16
        for i in range(m_blocks):
            cnt = self._lfsr_double(cnt)
            flag = 0x18 if i == m_blocks - 1 else 0x10
            tk3 = cnt + bytes([flag]) + b"\x00" * 8
            tweakey = tk1 + tk2 + tk3
            
            c_blk = self._skinny_128_384_encrypt(s, tweakey)
            m_blk = padded_m[i*16 : i*16 + 16]
            c_out = bytes(x ^ y for x, y in zip(c_blk, m_blk))
            ciphertext.extend(c_out)
            s = self._skinny_128_384_encrypt(bytes(x ^ y for x, y in zip(s, m_blk)), tweakey)

        ct = bytes(ciphertext[:len(plaintext)])
        
        cnt = self._lfsr_double(cnt)
        tk3 = cnt + b"\x04" + b"\x00" * 8
        tweakey = tk1 + tk2 + tk3
        tag = self._skinny_128_384_encrypt(s, tweakey)

        return ct, tag

    def decrypt(self, key: bytes, nonce: bytes, ciphertext: bytes, tag: bytes, ad: bytes = b"") -> bytes:
        if len(key) != self.key_bytes:
            raise ValueError(f"Romulus-N key size must be {self.key_bytes} bytes")
        if len(nonce) != self.nonce_bytes:
            raise ValueError(f"Romulus-N nonce size must be {self.nonce_bytes} bytes")

        tk1 = nonce
        tk2 = key
        cnt = b"\x01" + b"\x00" * 6

        padded_ad = ad
        if len(padded_ad) == 0:
            padded_ad = b"\x00" * 16
        elif len(padded_ad) % 16 != 0:
            padded_ad += b"\x80" + b"\x00" * (15 - (len(padded_ad) % 16))

        s = b"\x00" * 16
        ad_blocks = len(padded_ad) // 16
        for i in range(ad_blocks):
            cnt = self._lfsr_double(cnt)
            flag = 0x08 if i == ad_blocks - 1 else 0x00
            tk3 = cnt + bytes([flag]) + b"\x00" * 8
            tweakey = tk1 + tk2 + tk3
            
            blk = padded_ad[i*16 : i*16 + 16]
            s = self._skinny_128_384_encrypt(bytes(x ^ y for x, y in zip(s, blk)), tweakey)

        plaintext = bytearray()
        c_len = len(ciphertext)
        num_blocks = (c_len + 15) // 16 if c_len > 0 else 1
        
        for i in range(num_blocks):
            cnt = self._lfsr_double(cnt)
            flag = 0x18 if i == num_blocks - 1 else 0x10
            tk3 = cnt + bytes([flag]) + b"\x00" * 8
            tweakey = tk1 + tk2 + tk3
            
            c_blk = self._skinny_128_384_encrypt(s, tweakey)
            
            if i == num_blocks - 1:
                rem = c_len % 16 if c_len % 16 != 0 else 16
                if c_len == 0:
                    rem = 0
            else:
                rem = 16
                
            c_in = ciphertext[i*16 : i*16 + rem]
            m_out_part = bytes(x ^ y for x, y in zip(c_blk[:rem], c_in))
            plaintext.extend(m_out_part)
            
            if i == num_blocks - 1:
                m_blk = m_out_part + b"\x80" + b"\x00" * (15 - rem)
            else:
                m_blk = m_out_part
                
            s = self._skinny_128_384_encrypt(bytes(x ^ y for x, y in zip(s, m_blk)), tweakey)

        m = bytes(plaintext)

        cnt = self._lfsr_double(cnt)
        tk3 = cnt + b"\x04" + b"\x00" * 8
        tweakey = tk1 + tk2 + tk3
        expected_tag = self._skinny_128_384_encrypt(s, tweakey)

        if expected_tag != tag:
            raise ValueError("Kimlik doğrulama başarısız — tag uyuşmuyor")

        return m


# ── Sparkle Permutation Family (Schwaemm / Esch) ──────────────────────────────

class SparklePermutation:
    RCON = [
        0xB7E15162, 0xBF715880, 0x38B4DA56, 0x324E7738,
        0xBB1185EB, 0x4F7C7B57, 0xCFBFA1C8, 0xC2B3293D
    ]

    @staticmethod
    def _rot(x, n):
        return (((x & 0xFFFFFFFF) >> n) | ((x & 0xFFFFFFFF) << (32 - n))) & 0xFFFFFFFF

    @staticmethod
    def _ell(x):
        x_xor = (x ^ (x << 16)) & 0xFFFFFFFF
        return SparklePermutation._rot(x_xor, 16)

    @staticmethod
    def _arxbox(x, y, c):
        x = (x + SparklePermutation._rot(y, 31)) & 0xFFFFFFFF
        y = (y ^ SparklePermutation._rot(x, 24)) & 0xFFFFFFFF
        x = (x ^ c) & 0xFFFFFFFF
        
        x = (x + SparklePermutation._rot(y, 17)) & 0xFFFFFFFF
        y = (y ^ SparklePermutation._rot(x, 17)) & 0xFFFFFFFF
        x = (x ^ c) & 0xFFFFFFFF
        
        x = (x + y) & 0xFFFFFFFF
        y = (y ^ SparklePermutation._rot(x, 31)) & 0xFFFFFFFF
        x = (x ^ c) & 0xFFFFFFFF
        
        x = (x + SparklePermutation._rot(y, 24)) & 0xFFFFFFFF
        y = (y ^ SparklePermutation._rot(x, 16)) & 0xFFFFFFFF
        x = (x ^ c) & 0xFFFFFFFF
        return x, y

    @staticmethod
    def linear_layer(x, y, brans):
        b = brans // 2
        
        tmp = 0
        for i in range(b):
            tmp ^= x[i]
        tmp = SparklePermutation._ell(tmp)
        for i in range(b):
            y[i+b] ^= (tmp ^ y[i])
            y[i+b] &= 0xFFFFFFFF
            
        tmp = 0
        for i in range(b):
            tmp ^= y[i]
        tmp = SparklePermutation._ell(tmp)
        for i in range(b):
            x[i+b] ^= (tmp ^ x[i])
            x[i+b] &= 0xFFFFFFFF
            
        tmp_swap = x[0]
        for i in range(b - 1):
            x[i] = x[i+b+1]
            x[i+b+1] = x[i+1]
        x[b-1] = x[b]
        x[b] = tmp_swap
        
        tmp_swap = y[0]
        for i in range(b - 1):
            y[i] = y[i+b+1]
            y[i+b+1] = y[i+1]
        y[b-1] = y[b]
        y[b] = tmp_swap

    @staticmethod
    def sparkle(x, y, brans, steps):
        for i in range(steps):
            y[0] ^= SparklePermutation.RCON[i % 8]
            y[0] &= 0xFFFFFFFF
            y[1] ^= i
            y[1] &= 0xFFFFFFFF
            
            for j in range(brans):
                x[j], y[j] = SparklePermutation._arxbox(x[j], y[j], SparklePermutation.RCON[j])
            
            SparklePermutation.linear_layer(x, y, brans)


# ── Schwaemm AEAD ─────────────────────────────────────────────────────────────

class SchwaemmAlgorithm:
    key_bytes    = 16
    nonce_bytes  = 16
    tag_bytes    = 16
    display_name = "Schwaemm"
    available    = True
    backend      = "Python"

    def _get_params(self, key_len, nonce_len):
        if key_len == 16 and nonce_len == 16:
            return 4, 2, 2, 7, 10, 16
        elif key_len == 16 and nonce_len == 32:
            return 6, 4, 2, 7, 11, 16
        elif key_len == 24 and nonce_len == 24:
            return 6, 3, 3, 7, 11, 24
        elif key_len == 32 and nonce_len == 32:
            return 8, 4, 4, 8, 12, 32
        else:
            raise ValueError(f"Geçersiz Schwaemm varyantı: key={key_len} byte, nonce={nonce_len} byte")

    def _get_word(self, x, y, idx):
        if idx % 2 == 0:
            return x[idx // 2]
        else:
            return y[idx // 2]

    def _set_word(self, x, y, idx, val):
        if idx % 2 == 0:
            x[idx // 2] = val & 0xFFFFFFFF
        else:
            y[idx // 2] = val & 0xFFFFFFFF

    def _rho_whi_aut(self, x, y, in_bytes, rate_brans, cap_brans, rate_bytes):
        inlen = len(in_bytes)
        in_padded = in_bytes + b"\x00" * ((rate_bytes - inlen) % rate_bytes)
        if inlen < rate_bytes:
            in_padded = bytearray(in_padded)
            in_padded[inlen] = 0x80
            in_padded = bytes(in_padded)
        inbuf = list(struct.unpack(f"<{rate_brans*2}I", in_padded))

        for i in range(rate_brans):
            left_idx = i
            right_idx = rate_brans + i
            tmp = self._get_word(x, y, left_idx)
            self._set_word(x, y, left_idx, self._get_word(x, y, right_idx))
            self._set_word(x, y, right_idx, self._get_word(x, y, right_idx) ^ tmp)

        for i in range(rate_brans):
            x[i] ^= inbuf[2*i]
            x[i] &= 0xFFFFFFFF
            y[i] ^= inbuf[2*i+1]
            y[i] &= 0xFFFFFFFF

        for i in range(rate_brans):
            x[i] ^= x[rate_brans + (i % cap_brans)]
            x[i] &= 0xFFFFFFFF
            y[i] ^= y[rate_brans + (i % cap_brans)]
            y[i] &= 0xFFFFFFFF

    def _rho_whi_enc(self, x, y, in_bytes, rate_brans, cap_brans, rate_bytes):
        inlen = len(in_bytes)
        in_padded = in_bytes + b"\x00" * ((rate_bytes - inlen) % rate_bytes)
        if inlen < rate_bytes:
            in_padded = bytearray(in_padded)
            in_padded[inlen] = 0x80
            in_padded = bytes(in_padded)
        inbuf = list(struct.unpack(f"<{rate_brans*2}I", in_padded))

        outbuf = [0] * (rate_brans * 2)
        for i in range(rate_brans):
            outbuf[2*i] = inbuf[2*i] ^ x[i]
            outbuf[2*i+1] = inbuf[2*i+1] ^ y[i]

        for i in range(rate_brans):
            left_idx = i
            right_idx = rate_brans + i
            tmp = self._get_word(x, y, left_idx)
            self._set_word(x, y, left_idx, self._get_word(x, y, right_idx))
            self._set_word(x, y, right_idx, self._get_word(x, y, right_idx) ^ tmp)

        for i in range(rate_brans):
            x[i] ^= inbuf[2*i]
            x[i] &= 0xFFFFFFFF
            y[i] ^= inbuf[2*i+1]
            y[i] &= 0xFFFFFFFF

        for i in range(rate_brans):
            x[i] ^= x[rate_brans + (i % cap_brans)]
            x[i] &= 0xFFFFFFFF
            y[i] ^= y[rate_brans + (i % cap_brans)]
            y[i] &= 0xFFFFFFFF

        out_packed = struct.pack(f"<{rate_brans*2}I", *outbuf)
        return out_packed[:inlen]

    def _rho_whi_dec(self, x, y, in_bytes, rate_brans, cap_brans, rate_bytes):
        inlen = len(in_bytes)
        in_padded = in_bytes + b"\x00" * ((rate_bytes - inlen) % rate_bytes)
        if inlen < rate_bytes:
            in_padded = bytearray(in_padded)
            in_padded[inlen] = 0x80
            in_padded = bytes(in_padded)
        inbuf = list(struct.unpack(f"<{rate_brans*2}I", in_padded))

        state_x_buf = list(x)
        state_y_buf = list(y)

        outbuf = [0] * (rate_brans * 2)
        for i in range(rate_brans):
            outbuf[2*i] = inbuf[2*i] ^ x[i]
            outbuf[2*i+1] = inbuf[2*i+1] ^ y[i]

        for i in range(rate_brans):
            left_idx = i
            right_idx = rate_brans + i
            tmp = self._get_word(x, y, left_idx)
            self._set_word(x, y, left_idx, self._get_word(x, y, right_idx))
            self._set_word(x, y, right_idx, self._get_word(x, y, right_idx) ^ tmp)

        if inlen < rate_bytes:
            plaintext_padded = bytearray(struct.pack(f"<{rate_brans*2}I", *outbuf))
            plaintext_padded[inlen:] = b"\x00" * (rate_bytes - inlen)
            plaintext_padded[inlen] = 0x80
            outbuf_words = list(struct.unpack(f"<{rate_brans*2}I", plaintext_padded))
            for i in range(rate_brans):
                x[i] ^= outbuf_words[2*i]
                x[i] &= 0xFFFFFFFF
                y[i] ^= outbuf_words[2*i+1]
                y[i] &= 0xFFFFFFFF
        else:
            for i in range(rate_brans):
                x[i] ^= state_x_buf[i] ^ inbuf[2*i]
                x[i] &= 0xFFFFFFFF
                y[i] ^= state_y_buf[i] ^ inbuf[2*i+1]
                y[i] &= 0xFFFFFFFF

        for i in range(rate_brans):
            x[i] ^= x[rate_brans + (i % cap_brans)]
            x[i] &= 0xFFFFFFFF
            y[i] ^= y[rate_brans + (i % cap_brans)]
            y[i] &= 0xFFFFFFFF

        out_packed = struct.pack(f"<{rate_brans*2}I", *outbuf)
        return out_packed[:inlen]

    def encrypt(self, key: bytes, nonce: bytes, plaintext: bytes, ad: bytes = b"") -> tuple[bytes, bytes]:
        key_len = len(key)
        nonce_len = len(nonce)
        state_brans, rate_brans, cap_brans, steps_slim, steps_big, tag_len = self._get_params(key_len, nonce_len)

        x = [0] * state_brans
        y = [0] * state_brans

        key_words = list(struct.unpack(f"<{key_len//4}I", key))
        nonce_words = list(struct.unpack(f"<{nonce_len//4}I", nonce))

        for i in range(nonce_len // 8):
            x[i] = nonce_words[2*i]
            y[i] = nonce_words[2*i+1]
        for i in range(key_len // 8):
            x[rate_brans + i] = key_words[2*i]
            y[rate_brans + i] = key_words[2*i+1]

        SparklePermutation.sparkle(x, y, state_brans, steps_big)

        rate_bytes = rate_brans * 8
        ad_len = len(ad)
        if ad_len > 0:
            offset = 0
            while ad_len > rate_bytes:
                block = ad[offset : offset + rate_bytes]
                self._rho_whi_aut(x, y, block, rate_brans, cap_brans, rate_bytes)
                SparklePermutation.sparkle(x, y, state_brans, steps_slim)
                ad_len -= rate_bytes
                offset += rate_bytes

            const_a = (0 ^ (1 << cap_brans)) if ad_len < rate_bytes else (1 ^ (1 << cap_brans))
            y[state_brans - 1] ^= (const_a << 24)
            y[state_brans - 1] &= 0xFFFFFFFF
            self._rho_whi_aut(x, y, ad[offset : offset + ad_len], rate_brans, cap_brans, rate_bytes)
            SparklePermutation.sparkle(x, y, state_brans, steps_big)

        m_len = len(plaintext)
        ciphertext = bytearray()
        if m_len > 0:
            offset = 0
            while m_len > rate_bytes:
                block = plaintext[offset : offset + rate_bytes]
                c_block = self._rho_whi_enc(x, y, block, rate_brans, cap_brans, rate_bytes)
                ciphertext.extend(c_block)
                SparklePermutation.sparkle(x, y, state_brans, steps_slim)
                m_len -= rate_bytes
                offset += rate_bytes

            const_m = (2 ^ (1 << cap_brans)) if m_len < rate_bytes else (3 ^ (1 << cap_brans))
            y[state_brans - 1] ^= (const_m << 24)
            y[state_brans - 1] &= 0xFFFFFFFF
            c_block = self._rho_whi_enc(x, y, plaintext[offset : offset + m_len], rate_brans, cap_brans, rate_bytes)
            ciphertext.extend(c_block)
            SparklePermutation.sparkle(x, y, state_brans, steps_big)

        for i in range(key_len // 8):
            x[rate_brans + i] ^= key_words[2*i]
            x[rate_brans + i] &= 0xFFFFFFFF
            y[rate_brans + i] ^= key_words[2*i+1]
            y[rate_brans + i] &= 0xFFFFFFFF

        tag_words = []
        for i in range(tag_len // 8):
            tag_words.append(x[rate_brans + i])
            tag_words.append(y[rate_brans + i])

        tag = struct.pack(f"<{tag_len//4}I", *tag_words)
        return bytes(ciphertext), tag

    def decrypt(self, key: bytes, nonce: bytes, ciphertext: bytes, tag: bytes, ad: bytes = b"") -> bytes:
        key_len = len(key)
        nonce_len = len(nonce)
        state_brans, rate_brans, cap_brans, steps_slim, steps_big, tag_len = self._get_params(key_len, nonce_len)

        if len(tag) != tag_len:
            raise ValueError(f"Tag must be exactly {tag_len} bytes")

        x = [0] * state_brans
        y = [0] * state_brans

        key_words = list(struct.unpack(f"<{key_len//4}I", key))
        nonce_words = list(struct.unpack(f"<{nonce_len//4}I", nonce))

        for i in range(nonce_len // 8):
            x[i] = nonce_words[2*i]
            y[i] = nonce_words[2*i+1]
        for i in range(key_len // 8):
            x[rate_brans + i] = key_words[2*i]
            y[rate_brans + i] = key_words[2*i+1]

        SparklePermutation.sparkle(x, y, state_brans, steps_big)

        rate_bytes = rate_brans * 8
        ad_len = len(ad)
        if ad_len > 0:
            offset = 0
            while ad_len > rate_bytes:
                block = ad[offset : offset + rate_bytes]
                self._rho_whi_aut(x, y, block, rate_brans, cap_brans, rate_bytes)
                SparklePermutation.sparkle(x, y, state_brans, steps_slim)
                ad_len -= rate_bytes
                offset += rate_bytes

            const_a = (0 ^ (1 << cap_brans)) if ad_len < rate_bytes else (1 ^ (1 << cap_brans))
            y[state_brans - 1] ^= (const_a << 24)
            y[state_brans - 1] &= 0xFFFFFFFF
            self._rho_whi_aut(x, y, ad[offset : offset + ad_len], rate_brans, cap_brans, rate_bytes)
            SparklePermutation.sparkle(x, y, state_brans, steps_big)

        c_len = len(ciphertext)
        plaintext = bytearray()
        if c_len > 0:
            offset = 0
            while c_len > rate_bytes:
                block = ciphertext[offset : offset + rate_bytes]
                m_block = self._rho_whi_dec(x, y, block, rate_brans, cap_brans, rate_bytes)
                plaintext.extend(m_block)
                SparklePermutation.sparkle(x, y, state_brans, steps_slim)
                c_len -= rate_bytes
                offset += rate_bytes

            const_m = (2 ^ (1 << cap_brans)) if c_len < rate_bytes else (3 ^ (1 << cap_brans))
            y[state_brans - 1] ^= (const_m << 24)
            y[state_brans - 1] &= 0xFFFFFFFF
            m_block = self._rho_whi_dec(x, y, ciphertext[offset : offset + c_len], rate_brans, cap_brans, rate_bytes)
            plaintext.extend(m_block)
            SparklePermutation.sparkle(x, y, state_brans, steps_big)

        for i in range(key_len // 8):
            x[rate_brans + i] ^= key_words[2*i]
            x[rate_brans + i] &= 0xFFFFFFFF
            y[rate_brans + i] ^= key_words[2*i+1]
            y[rate_brans + i] &= 0xFFFFFFFF

        expected_tag_words = []
        for i in range(tag_len // 8):
            expected_tag_words.append(x[rate_brans + i])
            expected_tag_words.append(y[rate_brans + i])

        expected_tag = struct.pack(f"<{tag_len//4}I", *expected_tag_words)
        if expected_tag != tag:
            raise ValueError("Kimlik doğrulama başarısız — tag uyuşmuyor")

        return bytes(plaintext)


# ── Esch Hash ─────────────────────────────────────────────────────────────────

class EschAlgorithm:
    available = True
    backend = "Python"

    def _get_params(self, variant):
        if variant == "esch256":
            return 6, 32, 7, 11
        elif variant == "esch384":
            return 8, 48, 8, 12
        else:
            raise ValueError("Geçersiz Esch varyantı (esch256 veya esch384)")

    def hash(self, data: bytes, variant="esch256") -> bytes:
        state_brans, digest_bytes, steps_slim, steps_big = self._get_params(variant)
        
        x = [0] * state_brans
        y = [0] * state_brans

        def add_msg_blk(in_bytes):
            inlen = len(in_bytes)
            buffer = bytearray(16)
            buffer[:inlen] = in_bytes
            if inlen < 16:
                buffer[inlen] = 0x80
            
            tmpx = 0
            tmpy = 0
            buffer_words = list(struct.unpack("<4I", buffer))
            for i in range(0, 4, 2):
                tmpx ^= buffer_words[i]
                tmpy ^= buffer_words[i+1]
            
            tmpx = SparklePermutation._ell(tmpx)
            tmpy = SparklePermutation._ell(tmpy)
            
            for i in range(2):
                x[i] ^= (buffer_words[2*i] ^ tmpy)
                x[i] &= 0xFFFFFFFF
                y[i] ^= (buffer_words[2*i+1] ^ tmpx)
                y[i] &= 0xFFFFFFFF

        offset = 0
        inlen = len(data)
        while inlen > 16:
            block = data[offset : offset + 16]
            add_msg_blk(block)
            SparklePermutation.sparkle(x, y, state_brans, steps_slim)
            inlen -= 16
            offset += 16

        last_block = data[offset : offset + inlen]
        const_val = (1 << 24) if inlen < 16 else (2 << 24)
        y[(state_brans // 2) - 1] ^= const_val
        y[(state_brans // 2) - 1] &= 0xFFFFFFFF
        
        add_msg_blk(last_block)
        SparklePermutation.sparkle(x, y, state_brans, steps_big)

        digest_words = digest_bytes // 4
        buffer_out = []
        
        rate_brans = 2
        for i in range(rate_brans):
            buffer_out.append(x[i])
            buffer_out.append(y[i])
            
        while len(buffer_out) < digest_words:
            SparklePermutation.sparkle(x, y, state_brans, steps_slim)
            for i in range(rate_brans):
                buffer_out.append(x[i])
                buffer_out.append(y[i])

        digest_pack = struct.pack(f"<{digest_words}I", *buffer_out[:digest_words])
        return digest_pack


# ── Algorithm registry ────────────────────────────────────────────────────────

ALGOS = {
    "grain128aead": AEADAlgorithm("grain.dll",         16, 12,  8, "Grain-128 AEAD"),
    "gift-cofb":    AEADAlgorithm("gift_cofb.dll",     16, 16, 16, "GIFT-COFB"),
    "isap":         AEADAlgorithm("libisap.dll",        16, 16, 16, "ISAP"),
    "ascon":        AEADAlgorithm("ascon.dll",          20, 16, 16, "ASCON-80pq"),  # 160-bit key
    "xoodyak":      AEADAlgorithm("xoodyak_aead.dll",  16, 16, 16, "XOODYAK"),
    "hc-128":       HC128Algorithm(),
    "hc-256":       HC256Algorithm(),
    "rc4":          RC4Algorithm(),
    "rabbit":       RabbitAlgorithm(),
    
    # 8 Missing Cryptographic Algorithms
    "a5-1":         A51Algorithm(),
    "e0":           E0Algorithm(),
    "trivium":      TriviumAlgorithm(),
    "mickey":       MickeyAlgorithm(),
    "grainstream":  GrainStreamAlgorithm(),
    "tinyjambu":    TinyJambuAlgorithm(),
    "romulus":      RomulusAlgorithm(),
    "schwaemm":     SchwaemmAlgorithm(),
    "esch":         EschAlgorithm(),
}

SALSA20 = Salsa20Algorithm("salsa20.dll")


