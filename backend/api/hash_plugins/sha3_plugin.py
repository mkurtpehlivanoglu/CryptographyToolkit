import sys
from pathlib import Path
import hashlib

sys.path.insert(0, str(Path(__file__).parent.parent.resolve()))
from hash_registry import HashPlugin

class SHA3_224Plugin(HashPlugin):
    @property
    def id(self) -> str:
        return "sha3_224"
    @property
    def name(self) -> str:
        return "SHA3-224"
    @property
    def description(self) -> str:
        return "SHA-3 with 224-bit digest size."
    @property
    def digest_size(self) -> int:
        return 28
    def compute_hash(self, data: bytes) -> bytes:
        return hashlib.sha3_224(data).digest()

class SHA3_256Plugin(HashPlugin):
    @property
    def id(self) -> str:
        return "sha3_256"
    @property
    def name(self) -> str:
        return "SHA3-256"
    @property
    def description(self) -> str:
        return "SHA-3 with 256-bit digest size."
    @property
    def digest_size(self) -> int:
        return 32
    def compute_hash(self, data: bytes) -> bytes:
        return hashlib.sha3_256(data).digest()

class SHA3_384Plugin(HashPlugin):
    @property
    def id(self) -> str:
        return "sha3_384"
    @property
    def name(self) -> str:
        return "SHA3-384"
    @property
    def description(self) -> str:
        return "SHA-3 with 384-bit digest size."
    @property
    def digest_size(self) -> int:
        return 48
    def compute_hash(self, data: bytes) -> bytes:
        return hashlib.sha3_384(data).digest()

class SHA3_512Plugin(HashPlugin):
    @property
    def id(self) -> str:
        return "sha3_512"
    @property
    def name(self) -> str:
        return "SHA3-512"
    @property
    def description(self) -> str:
        return "SHA-3 with 512-bit digest size."
    @property
    def digest_size(self) -> int:
        return 64
    def compute_hash(self, data: bytes) -> bytes:
        return hashlib.sha3_512(data).digest()
