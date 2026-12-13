"""Hash primitives used throughout Bitcoin.

Bitcoin leans on two compositions:
- double-SHA256 (``sha256d``) for block/tx IDs and Base58Check checksums
- hash160 = RIPEMD160(SHA256(x)) for public-key / script hashes (addresses)
"""
from __future__ import annotations

import hashlib


def sha256(b: bytes) -> bytes:
    return hashlib.sha256(b).digest()


def sha256d(b: bytes) -> bytes:
    """Double SHA-256."""
    return hashlib.sha256(hashlib.sha256(b).digest()).digest()


def ripemd160(b: bytes) -> bytes:
    h = hashlib.new("ripemd160")
    h.update(b)
    return h.digest()


def hash160(b: bytes) -> bytes:
    """RIPEMD160(SHA256(x)) — the public-key hash behind P2PKH/P2WPKH."""
    return ripemd160(sha256(b))
