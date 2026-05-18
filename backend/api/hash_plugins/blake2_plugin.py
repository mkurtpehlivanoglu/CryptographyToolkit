import sys
from pathlib import Path
import hashlib

sys.path.insert(0, str(Path(__file__).parent.parent.resolve()))
from hash_registry import HashPlugin

class Blake2bPlugin(HashPlugin):
    @property
    def id(self) -> str:
        return "blake2b"
    @property
    def name(self) -> str:
        return "BLAKE2b"
    @property
    def description(self) -> str:
        return "BLAKE2b cryptographic hash function."
    @property
    def digest_size(self) -> int:
        return 64
    def compute_hash(self, data: bytes) -> bytes:
        return hashlib.blake2b(data).digest()

class Blake2sPlugin(HashPlugin):
    @property
    def id(self) -> str:
        return "blake2s"
    @property
    def name(self) -> str:
        return "BLAKE2s"
    @property
    def description(self) -> str:
        return "BLAKE2s cryptographic hash function."
    @property
    def digest_size(self) -> int:
        return 32
    def compute_hash(self, data: bytes) -> bytes:
        return hashlib.blake2s(data).digest()
