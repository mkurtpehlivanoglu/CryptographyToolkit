import os
import sys
import ctypes
from flask import Flask, request, jsonify

# Ensure we can import from the current directory
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hash_registry import HashRegistry

plugin_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hash_plugins")
HashRegistry.load_plugins(plugin_dir)

app = Flask(__name__)

def load_dll(path):
    try: return ctypes.CDLL(path)
    except OSError: return None

_dll_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "grain.dll")
lib = load_dll(_dll_path)

_xoodyak_aead_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "xoodyak_aead.dll")
lib_xoodyak_aead = load_dll(_xoodyak_aead_path)

_xoodyak_hash_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "xoodyak_hash.dll")
lib_xoodyak_hash = load_dll(_xoodyak_hash_path)

_elephant160_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "elephant160.dll")
_elephant176_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "elephant176.dll")
_elephant200_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "elephant200.dll")

lib_elephant160 = load_dll(_elephant160_path)
lib_elephant176 = load_dll(_elephant176_path)
lib_elephant200 = load_dll(_elephant200_path)

_pb128_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "photonbeetle128.dll")
_pb32_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "photonbeetle32.dll")
_pbhash_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "photonbeetlehash.dll")

lib_pb128 = load_dll(_pb128_path)
lib_pb32 = load_dll(_pb32_path)
lib_pbhash = load_dll(_pbhash_path)

# Set up argtypes for grain and xoodyak AEAD (they share the same signature)
aead_argtypes = [
    ctypes.POINTER(ctypes.c_ubyte),
    ctypes.POINTER(ctypes.c_ulonglong),
    ctypes.POINTER(ctypes.c_ubyte),
    ctypes.c_ulonglong,
    ctypes.POINTER(ctypes.c_ubyte),
    ctypes.c_ulonglong,
    ctypes.POINTER(ctypes.c_ubyte),
    ctypes.POINTER(ctypes.c_ubyte),
    ctypes.POINTER(ctypes.c_ubyte),
]

decrypt_argtypes = [
    ctypes.POINTER(ctypes.c_ubyte),
    ctypes.POINTER(ctypes.c_ulonglong),
    ctypes.POINTER(ctypes.c_ubyte),
    ctypes.POINTER(ctypes.c_ubyte),
    ctypes.c_ulonglong,
    ctypes.POINTER(ctypes.c_ubyte),
    ctypes.c_ulonglong,
    ctypes.POINTER(ctypes.c_ubyte),
    ctypes.POINTER(ctypes.c_ubyte),
]

if lib:
    try:
        lib.crypto_aead_encrypt.restype = ctypes.c_int
        lib.crypto_aead_encrypt.argtypes = aead_argtypes
        lib.crypto_aead_decrypt.restype = ctypes.c_int
        lib.crypto_aead_decrypt.argtypes = decrypt_argtypes
    except AttributeError:
        lib = None

if lib_xoodyak_aead:
    try:
        lib_xoodyak_aead.crypto_aead_encrypt.restype = ctypes.c_int
        lib_xoodyak_aead.crypto_aead_encrypt.argtypes = aead_argtypes
        lib_xoodyak_aead.crypto_aead_decrypt.restype = ctypes.c_int
        lib_xoodyak_aead.crypto_aead_decrypt.argtypes = decrypt_argtypes
    except AttributeError:
        lib_xoodyak_aead = None

for lib_aead in [lib_elephant160, lib_elephant176, lib_elephant200, lib_pb128, lib_pb32]:
    if lib_aead:
        try:
            lib_aead.crypto_aead_encrypt.restype = ctypes.c_int
            lib_aead.crypto_aead_encrypt.argtypes = aead_argtypes
            lib_aead.crypto_aead_decrypt.restype = ctypes.c_int
            lib_aead.crypto_aead_decrypt.argtypes = decrypt_argtypes
        except AttributeError:
            pass  # Function not exported by this DLL, will fail gracefully at runtime

if lib_pbhash:
    try:
        lib_pbhash.crypto_hash.restype = ctypes.c_int
        lib_pbhash.crypto_hash.argtypes = [
            ctypes.POINTER(ctypes.c_ubyte),
            ctypes.POINTER(ctypes.c_ubyte),
            ctypes.c_ulonglong,
        ]
    except AttributeError:
        lib_pbhash = None

if lib_xoodyak_hash:
    try:
        lib_xoodyak_hash.crypto_hash.restype = ctypes.c_int
        lib_xoodyak_hash.crypto_hash.argtypes = [
            ctypes.POINTER(ctypes.c_ubyte),
            ctypes.POINTER(ctypes.c_ubyte),
            ctypes.c_ulonglong,
        ]
    except AttributeError:
        lib_xoodyak_hash = None

@app.route("/encrypt", methods=["POST"])
@app.route("/v1/grain128aeadv2/encrypt", methods=["POST"])
def encrypt():
    if not lib:
        return jsonify({"error": "Grain DLL not loaded"}), 500
    data = request.get_json()
    try:
        key = bytes.fromhex(data["key"])
        iv = bytes.fromhex(data["iv"])
        plaintext = bytes.fromhex(data.get("plaintext", ""))
        ad = bytes.fromhex(data.get("ad", ""))
    except (KeyError, ValueError) as e:
        return jsonify({"error": str(e)}), 400

    m_buf = (ctypes.c_ubyte * len(plaintext)).from_buffer_copy(plaintext) if plaintext else None
    ad_buf = (ctypes.c_ubyte * len(ad)).from_buffer_copy(ad) if ad else None
    key_buf = (ctypes.c_ubyte * len(key)).from_buffer_copy(key)
    nonce_buf = (ctypes.c_ubyte * len(iv)).from_buffer_copy(iv)
    nsec_buf = ctypes.cast(None, ctypes.POINTER(ctypes.c_ubyte))

    max_c_len = len(plaintext) + 8
    c_buf = (ctypes.c_ubyte * max_c_len)()
    clen = ctypes.c_ulonglong(0)

    result = lib.crypto_aead_encrypt(
        c_buf, ctypes.byref(clen),
        m_buf, len(plaintext),
        ad_buf, len(ad),
        nsec_buf,
        nonce_buf,
        key_buf,
    )

    if result != 0:
        return jsonify({"error": f"Encryption failed with code {result}"}), 500

    output = bytes(c_buf[: clen.value])
    ciphertext = output[: len(plaintext)]
    tag = output[len(plaintext):]
    return jsonify({"ciphertext": ciphertext.hex().upper(), "tag": tag.hex().upper()})

@app.route("/decrypt", methods=["POST"])
@app.route("/v1/grain128aeadv2/decrypt", methods=["POST"])
def decrypt():
    if not lib:
        return jsonify({"error": "Grain DLL not loaded"}), 500
    data = request.json
    try:
        key = bytes.fromhex(data["key"])
        nonce = bytes.fromhex(data["iv"])
        ad = bytes.fromhex(data.get("ad", ""))
        ciphertext = bytes.fromhex(data["ciphertext"])
        tag = bytes.fromhex(data["tag"])
        
        combined = ciphertext + tag
        
        m_buf = (ctypes.c_ubyte * len(ciphertext))()
        mlen = ctypes.c_ulonglong(0)
        c_buf = (ctypes.c_ubyte * len(combined)).from_buffer_copy(combined)
        ad_buf = (ctypes.c_ubyte * len(ad)).from_buffer_copy(ad) if ad else None
        nonce_buf = (ctypes.c_ubyte * len(nonce)).from_buffer_copy(nonce)
        key_buf = (ctypes.c_ubyte * len(key)).from_buffer_copy(key)
        nsec_buf = ctypes.cast(None, ctypes.POINTER(ctypes.c_ubyte))
        
        res = lib.crypto_aead_decrypt(
            m_buf, ctypes.byref(mlen), nsec_buf, c_buf, len(combined), ad_buf, len(ad), nonce_buf, key_buf
        )
        
        if res != 0:
            return jsonify({"error": "Authentication failed (invalid tag)"}), 400
            
        return jsonify({
            "plaintext": bytes(m_buf)[:mlen.value].hex().upper(),
            "message": "Decryption successful"
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route("/xoodyak/encrypt", methods=["POST"])
def xoodyak_encrypt():
    if not lib_xoodyak_aead:
        return jsonify({"error": "Xoodyak AEAD DLL not loaded"}), 500
    data = request.get_json()
    try:
        key = bytes.fromhex(data["key"])
        iv = bytes.fromhex(data["iv"])
        plaintext = bytes.fromhex(data.get("plaintext", ""))
        ad = bytes.fromhex(data.get("ad", ""))
    except (KeyError, ValueError) as e:
        return jsonify({"error": str(e)}), 400

    m_buf = (ctypes.c_ubyte * len(plaintext)).from_buffer_copy(plaintext) if plaintext else None
    ad_buf = (ctypes.c_ubyte * len(ad)).from_buffer_copy(ad) if ad else None
    key_buf = (ctypes.c_ubyte * len(key)).from_buffer_copy(key)
    nonce_buf = (ctypes.c_ubyte * len(iv)).from_buffer_copy(iv)
    nsec_buf = ctypes.cast(None, ctypes.POINTER(ctypes.c_ubyte))

    # Xoodyak uses 16 byte tag
    max_c_len = len(plaintext) + 16
    c_buf = (ctypes.c_ubyte * max_c_len)()
    clen = ctypes.c_ulonglong(0)

    result = lib_xoodyak_aead.crypto_aead_encrypt(
        c_buf, ctypes.byref(clen),
        m_buf, len(plaintext),
        ad_buf, len(ad),
        nsec_buf,
        nonce_buf,
        key_buf,
    )

    if result != 0:
        return jsonify({"error": f"Xoodyak Encryption failed with code {result}"}), 500

    output = bytes(c_buf[: clen.value])
    ciphertext = output[: len(plaintext)]
    tag = output[len(plaintext):]
    return jsonify({"ciphertext": ciphertext.hex().upper(), "tag": tag.hex().upper()})

@app.route("/xoodyak/hash", methods=["POST"])
def xoodyak_hash():
    if not lib_xoodyak_hash:
        return jsonify({"error": "Xoodyak Hash DLL not loaded"}), 500
    data = request.get_json()
    try:
        message = bytes.fromhex(data.get("message", ""))
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    m_buf = (ctypes.c_ubyte * len(message)).from_buffer_copy(message) if message else None
    out_buf = (ctypes.c_ubyte * 32)() # Xoodyak Hash is 32 bytes

    result = lib_xoodyak_hash.crypto_hash(out_buf, m_buf, len(message))

    if result != 0:
        return jsonify({"error": f"Xoodyak Hash failed with code {result}"}), 500

    return jsonify({"hash": bytes(out_buf).hex().upper()})

@app.route("/xoodyak/decrypt", methods=["POST"])
def xoodyak_decrypt():
    if not lib_xoodyak_aead:
        return jsonify({"error": "Xoodyak AEAD DLL not loaded"}), 500
    
    data = request.json
    try:
        key = bytes.fromhex(data["key"])
        nonce = bytes.fromhex(data["iv"])
        ad = bytes.fromhex(data.get("ad", ""))
        ciphertext = bytes.fromhex(data["ciphertext"])
        tag = bytes.fromhex(data["tag"])
        
        # Combined ciphertext + tag for NIST API
        combined = ciphertext + tag
        
        m_buf = (ctypes.c_ubyte * len(ciphertext))()
        mlen = ctypes.c_ulonglong(0)
        c_buf = (ctypes.c_ubyte * len(combined)).from_buffer_copy(combined)
        ad_buf = (ctypes.c_ubyte * len(ad)).from_buffer_copy(ad) if ad else None
        nonce_buf = (ctypes.c_ubyte * len(nonce)).from_buffer_copy(nonce)
        key_buf = (ctypes.c_ubyte * len(key)).from_buffer_copy(key)
        nsec_buf = ctypes.cast(None, ctypes.POINTER(ctypes.c_ubyte))
        
        res = lib_xoodyak_aead.crypto_aead_decrypt(
            m_buf, ctypes.byref(mlen), nsec_buf, c_buf, len(combined), ad_buf, len(ad), nonce_buf, key_buf
        )
        
        if res != 0:
            return jsonify({"error": "Authentication failed (invalid tag)"}), 400
            
        return jsonify({
            "plaintext": bytes(m_buf)[:mlen.value].hex().upper(),
            "message": "Decryption successful"
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route("/elephant/encrypt", methods=["POST"])
def elephant_encrypt():
    data = request.get_json()
    variant = data.get("variant", "160")
    
    if variant == "160":
        lib = lib_elephant160
        tag_len = 8
    elif variant == "176":
        lib = lib_elephant176
        tag_len = 8
    elif variant == "200":
        lib = lib_elephant200
        tag_len = 16
    else:
        return jsonify({"error": "Unknown variant"}), 400

    if not lib:
        return jsonify({"error": f"Elephant {variant} DLL not loaded"}), 500

    try:
        key = bytes.fromhex(data["key"])
        iv = bytes.fromhex(data["iv"])
        plaintext = bytes.fromhex(data.get("plaintext", ""))
        ad = bytes.fromhex(data.get("ad", ""))
    except (KeyError, ValueError) as e:
        return jsonify({"error": str(e)}), 400

    m_buf = (ctypes.c_ubyte * len(plaintext)).from_buffer_copy(plaintext) if plaintext else None
    ad_buf = (ctypes.c_ubyte * len(ad)).from_buffer_copy(ad) if ad else None
    key_buf = (ctypes.c_ubyte * len(key)).from_buffer_copy(key)
    nonce_buf = (ctypes.c_ubyte * len(iv)).from_buffer_copy(iv)
    nsec_buf = ctypes.cast(None, ctypes.POINTER(ctypes.c_ubyte))

    max_c_len = len(plaintext) + tag_len
    c_buf = (ctypes.c_ubyte * max_c_len)()
    clen = ctypes.c_ulonglong(0)

    result = lib.crypto_aead_encrypt(
        c_buf, ctypes.byref(clen),
        m_buf, len(plaintext),
        ad_buf, len(ad),
        nsec_buf,
        nonce_buf,
        key_buf,
    )

    if result != 0:
        return jsonify({"error": f"Elephant Encryption failed with code {result}"}), 500

    output = bytes(c_buf[: clen.value])
    ciphertext = output[: len(plaintext)]
    tag = output[len(plaintext):]
    return jsonify({"ciphertext": ciphertext.hex().upper(), "tag": tag.hex().upper()})

@app.route("/elephant/decrypt", methods=["POST"])
def elephant_decrypt():
    data = request.get_json()
    variant = data.get("variant", "160")
    
    if variant == "160":
        lib = lib_elephant160
    elif variant == "176":
        lib = lib_elephant176
    elif variant == "200":
        lib = lib_elephant200
    else:
        return jsonify({"error": "Unknown variant"}), 400

    if not lib:
        return jsonify({"error": f"Elephant {variant} DLL not loaded"}), 500

    try:
        key = bytes.fromhex(data["key"])
        nonce = bytes.fromhex(data["iv"])
        ad = bytes.fromhex(data.get("ad", ""))
        ciphertext = bytes.fromhex(data["ciphertext"])
        tag = bytes.fromhex(data["tag"])
        
        combined = ciphertext + tag
        
        m_buf = (ctypes.c_ubyte * len(ciphertext))()
        mlen = ctypes.c_ulonglong(0)
        c_buf = (ctypes.c_ubyte * len(combined)).from_buffer_copy(combined)
        ad_buf = (ctypes.c_ubyte * len(ad)).from_buffer_copy(ad) if ad else None
        nonce_buf = (ctypes.c_ubyte * len(nonce)).from_buffer_copy(nonce)
        key_buf = (ctypes.c_ubyte * len(key)).from_buffer_copy(key)
        nsec_buf = ctypes.cast(None, ctypes.POINTER(ctypes.c_ubyte))
        
        res = lib.crypto_aead_decrypt(
            m_buf, ctypes.byref(mlen), nsec_buf, c_buf, len(combined), ad_buf, len(ad), nonce_buf, key_buf
        )
        
        if res != 0:
            return jsonify({"error": "Authentication failed (invalid tag)"}), 400
            
        return jsonify({
            "plaintext": bytes(m_buf)[:mlen.value].hex().upper(),
            "message": "Decryption successful"
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route("/photonbeetle/encrypt", methods=["POST"])
def photonbeetle_encrypt():
    data = request.get_json()
    variant = data.get("variant", "128")

    if variant == "128":
        lib = lib_pb128
    elif variant == "32":
        lib = lib_pb32
    else:
        return jsonify({"error": "Unknown variant"}), 400

    if not lib:
        return jsonify({"error": f"Photon-Beetle {variant} DLL not loaded"}), 500

    try:
        key = bytes.fromhex(data["key"])
        iv = bytes.fromhex(data["iv"])
        plaintext = bytes.fromhex(data.get("plaintext", ""))
        ad = bytes.fromhex(data.get("ad", ""))
    except (KeyError, ValueError) as e:
        return jsonify({"error": str(e)}), 400

    m_buf = (ctypes.c_ubyte * len(plaintext)).from_buffer_copy(plaintext) if plaintext else None
    ad_buf = (ctypes.c_ubyte * len(ad)).from_buffer_copy(ad) if ad else None
    key_buf = (ctypes.c_ubyte * len(key)).from_buffer_copy(key)
    nonce_buf = (ctypes.c_ubyte * len(iv)).from_buffer_copy(iv)
    nsec_buf = ctypes.cast(None, ctypes.POINTER(ctypes.c_ubyte))

    max_c_len = len(plaintext) + 16
    c_buf = (ctypes.c_ubyte * max_c_len)()
    clen = ctypes.c_ulonglong(0)

    result = lib.crypto_aead_encrypt(
        c_buf, ctypes.byref(clen),
        m_buf, len(plaintext),
        ad_buf, len(ad),
        nsec_buf,
        nonce_buf,
        key_buf,
    )

    if result != 0:
        return jsonify({"error": f"Photon-Beetle Encryption failed with code {result}"}), 500

    output = bytes(c_buf[: clen.value])
    ciphertext = output[: len(plaintext)]
    tag = output[len(plaintext):]
    return jsonify({"ciphertext": ciphertext.hex().upper(), "tag": tag.hex().upper()})

@app.route("/photonbeetle/decrypt", methods=["POST"])
def photonbeetle_decrypt():
    data = request.get_json()
    variant = data.get("variant", "128")

    if variant == "128":
        lib = lib_pb128
    elif variant == "32":
        lib = lib_pb32
    else:
        return jsonify({"error": "Unknown variant"}), 400

    if not lib:
        return jsonify({"error": f"Photon-Beetle {variant} DLL not loaded"}), 500

    try:
        key = bytes.fromhex(data["key"])
        nonce = bytes.fromhex(data["iv"])
        ad = bytes.fromhex(data.get("ad", ""))
        ciphertext = bytes.fromhex(data["ciphertext"])
        tag = bytes.fromhex(data["tag"])
        
        combined = ciphertext + tag
        
        m_buf = (ctypes.c_ubyte * len(ciphertext))()
        mlen = ctypes.c_ulonglong(0)
        c_buf = (ctypes.c_ubyte * len(combined)).from_buffer_copy(combined)
        ad_buf = (ctypes.c_ubyte * len(ad)).from_buffer_copy(ad) if ad else None
        nonce_buf = (ctypes.c_ubyte * len(nonce)).from_buffer_copy(nonce)
        key_buf = (ctypes.c_ubyte * len(key)).from_buffer_copy(key)
        nsec_buf = ctypes.cast(None, ctypes.POINTER(ctypes.c_ubyte))
        
        res = lib.crypto_aead_decrypt(
            m_buf, ctypes.byref(mlen), nsec_buf, c_buf, len(combined), ad_buf, len(ad), nonce_buf, key_buf
        )
        
        if res != 0:
            return jsonify({"error": "Authentication failed (invalid tag)"}), 400
            
        return jsonify({
            "plaintext": bytes(m_buf)[:mlen.value].hex().upper(),
            "message": "Decryption successful"
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route("/photonbeetle/hash", methods=["POST"])
def photonbeetle_hash():
    if not lib_pbhash:
        return jsonify({"error": "Photon-Beetle Hash DLL not loaded"}), 500
    
    data = request.get_json()
    try:
        message = bytes.fromhex(data.get("message", ""))
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    m_buf = (ctypes.c_ubyte * len(message)).from_buffer_copy(message) if message else None
    out_buf = (ctypes.c_ubyte * 32)() # Photon-Beetle Hash is 32 bytes

    result = lib_pbhash.crypto_hash(out_buf, m_buf, len(message))

    if result != 0:
        return jsonify({"error": f"Photon-Beetle Hash failed with code {result}"}), 500

    return jsonify({"hash": bytes(out_buf).hex().upper()})

from sbox_analyzer import SBoxAnalyzer

@app.route("/sbox/analyze", methods=["POST"])
def sbox_analyze():
    data = request.get_json()
    if not data or "sbox" not in data:
        return jsonify({"error": "Missing sbox array in request"}), 400
    
    sbox_array = data["sbox"]
    if not isinstance(sbox_array, list):
        return jsonify({"error": "S-box must be a list of integers"}), 400
        
    try:
        analyzer = SBoxAnalyzer(sbox_array)
        results = analyzer.analyze_all()
        results["ddt"] = analyzer.generate_ddt()
        results["lat"] = analyzer.generate_lat()
        if results["is_permutation"]:
            results["bct"] = analyzer.generate_bct()
        results["act"] = analyzer.generate_act()
            
        return jsonify(results)
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@app.route("/hash/algorithms", methods=["GET"])
def list_hash_algorithms():
    plugins = HashRegistry.get_all_plugins()
    algo_list = []
    for plugin in plugins.values():
        algo_list.append({
            "id": plugin.id,
            "name": plugin.name,
            "description": plugin.description,
            "digest_size": plugin.digest_size,
            "sidebar_group": plugin.sidebar_group,
            "sidebar_icon": plugin.sidebar_icon
        })
    return jsonify({"algorithms": algo_list})

@app.route("/hash/compute", methods=["POST"])
def compute_hash():
    data = request.get_json()
    if not data or "algorithm_id" not in data or "message" not in data:
        return jsonify({"error": "Missing algorithm_id or message in request"}), 400
    
    algo_id = data["algorithm_id"]
    try:
        # Check if the message is already bytes (e.g. utf-8 text from frontend that was hex encoded)
        # We will assume frontend sends a hex-encoded string of the message buffer
        message_hex = data.get("message", "")
        message_bytes = bytes.fromhex(message_hex)
    except ValueError as e:
        return jsonify({"error": f"Invalid hex in message: {str(e)}"}), 400

    try:
        hash_result = HashRegistry.compute_hash(algo_id, message_bytes)
        return jsonify({
            "algorithm_id": algo_id,
            "hash": hash_result.hex().upper()
        })
    except ValueError as e:
        return jsonify({"error": str(e)}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ── NEW UNIFIED ENDPOINTS FOR ASCON, GIFT, ISAP & STREAM CIPHERS ──
try:
    from extra_algos import ALGOS, SALSA20, chacha20poly1305_encrypt_impl, chacha20poly1305_decrypt_impl, CHACHA20POLY1305_AVAILABLE
except ImportError:
    ALGOS = {}
    SALSA20 = None
    CHACHA20POLY1305_AVAILABLE = False

@app.route("/v1/extra_crypto/<algo_id>/<operation>", methods=["POST"])
def extra_crypto(algo_id, operation):
    data = request.get_json()
    
    if algo_id == "esch":
        algo = ALGOS.get("esch")
        if not algo or not getattr(algo, "available", False):
            return jsonify({"error": "Esch Hash is not available"}), 404
        try:
            message_hex = data.get("message", "")
            message = bytes.fromhex(message_hex)
            variant = data.get("variant", "esch256")
            res = algo.hash(message, variant)
            return jsonify({
                "hash": res.hex().upper(),
                "implemented": True,
            })
        except Exception as e:
            return jsonify({"error": str(e)}), 400

    try:
        key = bytes.fromhex(data.get("key", ""))
        nonce = bytes.fromhex(data.get("nonce", ""))
        ad = bytes.fromhex(data.get("ad", ""))
    except ValueError as e:
        return jsonify({"error": f"Invalid hex formatting: {e}"}), 400

    if algo_id == "chacha20poly1305":
        if not CHACHA20POLY1305_AVAILABLE:
            return jsonify({"error": "ChaCha20Poly1305 is not available"}), 500
        try:
            if operation == "encrypt":
                plaintext = bytes.fromhex(data.get("plaintext", ""))
                res = chacha20poly1305_encrypt_impl(
                    key=key, nonce=nonce, plaintext=plaintext, aad=ad,
                    key_encoding="raw", nonce_encoding="raw", plaintext_encoding="raw", aad_encoding="raw", output_encoding="bytes"
                )
                return jsonify({
                    "ciphertext": res["ciphertext"].hex().upper(),
                    "tag": res["tag"].hex().upper(),
                    "implemented": True,
                })
            else:
                ciphertext = bytes.fromhex(data.get("ciphertext", ""))
                tag = bytes.fromhex(data.get("tag", ""))
                res = chacha20poly1305_decrypt_impl(
                    key=key, nonce=nonce, ciphertext=ciphertext, tag=tag, aad=ad,
                    key_encoding="raw", nonce_encoding="raw", ciphertext_encoding="raw", tag_encoding="raw", aad_encoding="raw", output_encoding="bytes"
                )
                return jsonify({
                    "plaintext": res["plaintext"].hex().upper(),
                    "implemented": True,
                })
        except Exception as e:
            return jsonify({"error": str(e)}), 400

    elif algo_id == "salsa20":
        if not SALSA20 or not SALSA20.available:
            return jsonify({"error": "Salsa20 is not available"}), 500
        try:
            input_data = bytes.fromhex(data.get("plaintext", data.get("ciphertext", "")))
            stream_index = data.get("stream_index", 0)
            res = SALSA20.crypt(key, nonce, input_data, stream_index)
            return jsonify({
                "ciphertext" if operation == "encrypt" else "plaintext": res.hex().upper(),
                "implemented": True,
            })
        except Exception as e:
            return jsonify({"error": str(e)}), 400

    else:
        # ASCON, GIFT-COFB, ISAP, HC-128, HC-256, RC4, Rabbit, A5/1, E0, Trivium, Mickey, GrainStream, TinyJAMBU, Romulus, Schwaemm
        algo = ALGOS.get(algo_id)
        if not algo or not getattr(algo, "available", False):
            return jsonify({"error": f"Algorithm {algo_id} is not available or not loaded"}), 404

        try:
            if operation == "encrypt":
                plaintext = bytes.fromhex(data.get("plaintext", ""))
                c, t = algo.encrypt(key, nonce, plaintext, ad)
                return jsonify({
                    "ciphertext": c.hex().upper(),
                    "tag": t.hex().upper(),
                    "implemented": True,
                })
            else:
                ciphertext = bytes.fromhex(data.get("ciphertext", ""))
                tag = bytes.fromhex(data.get("tag", ""))
                p = algo.decrypt(key, nonce, ciphertext, tag, ad)
                return jsonify({
                    "plaintext": p.hex().upper(),
                    "implemented": True,
                })
        except Exception as e:
            return jsonify({"error": str(e)}), 400


if __name__ == "__main__":
    app.run(port=5000, debug=True)
