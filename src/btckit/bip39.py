"""BIP39 — mnemonic seed phrases.

Entropy + a checksum are split into 11-bit groups, each selecting one of 2048
words. The mnemonic is stretched into a 512-bit seed with PBKDF2-HMAC-SHA512
(2048 rounds, salt "mnemonic" + optional passphrase).
"""
from __future__ import annotations

import hashlib
import os
import unicodedata

from .hashing import sha256

_WORDS: list[str] | None = None


def _wordlist() -> list[str]:
    global _WORDS
    if _WORDS is None:
        path = os.path.join(os.path.dirname(__file__), "data", "english.txt")
        with open(path, encoding="utf-8") as fh:
            _WORDS = [w.strip() for w in fh if w.strip()]
    return _WORDS


def generate_mnemonic(strength_bits: int = 128, entropy: bytes | None = None) -> str:
    if entropy is None:
        entropy = os.urandom(strength_bits // 8)
    strength_bits = len(entropy) * 8
    cs_len = strength_bits // 32
    bits = bin(int.from_bytes(entropy, "big"))[2:].zfill(strength_bits)
    cs_bits = bin(int.from_bytes(sha256(entropy), "big"))[2:].zfill(256)[:cs_len]
    bits += cs_bits
    words = _wordlist()
    return " ".join(words[int(bits[i:i + 11], 2)] for i in range(0, len(bits), 11))


def validate_mnemonic(mnemonic: str) -> bool:
    words = _wordlist()
    index = {w: i for i, w in enumerate(words)}
    parts = mnemonic.split()
    if len(parts) % 3 != 0:
        return False
    try:
        bits = "".join(bin(index[w])[2:].zfill(11) for w in parts)
    except KeyError:
        return False
    ent_len = len(bits) * 32 // 33
    ent_bits, cs_bits = bits[:ent_len], bits[ent_len:]
    entropy = int(ent_bits, 2).to_bytes(ent_len // 8, "big")
    expected = bin(int.from_bytes(sha256(entropy), "big"))[2:].zfill(256)[:len(cs_bits)]
    return expected == cs_bits


def mnemonic_to_seed(mnemonic: str, passphrase: str = "") -> bytes:
    m = unicodedata.normalize("NFKD", mnemonic)
    salt = unicodedata.normalize("NFKD", "mnemonic" + passphrase)
    return hashlib.pbkdf2_hmac("sha512", m.encode("utf-8"), salt.encode("utf-8"), 2048)
