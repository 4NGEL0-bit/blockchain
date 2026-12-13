"""BIP32 — hierarchical deterministic (HD) keys, with BIP44-style paths.

One seed deterministically generates a tree of keys. Each node derives children
via HMAC-SHA512 over the chain code; hardened children (index >= 2^31) require
the private key, isolating branches. Paths like m/44'/0'/0'/0/0 (BIP44) give
structured accounts.
"""
from __future__ import annotations

import hashlib
import hmac

from .base58 import b58check_encode
from .ecc import G, N
from .hashing import hash160
from .keys import PrivateKey, PublicKey

VER_MAIN_PRV = b"\x04\x88\xad\xe4"   # xprv
VER_MAIN_PUB = b"\x04\x88\xb2\x1e"   # xpub
HARDENED = 0x80000000


class HDKey:
    def __init__(self, key, chain_code: bytes, depth: int = 0,
                 parent_fp: bytes = b"\x00\x00\x00\x00", child: int = 0, private: bool = True):
        self.private = private
        self.chain_code = chain_code
        self.depth = depth
        self.parent_fp = parent_fp
        self.child = child
        if private:
            self.k = key % N
            self.K = PrivateKey(self.k).point
        else:
            self.k = None
            self.K = key

    @classmethod
    def from_seed(cls, seed: bytes) -> HDKey:
        I = hmac.new(b"Bitcoin seed", seed, hashlib.sha512).digest()
        return cls(int.from_bytes(I[:32], "big"), I[32:], private=True)

    def pub_sec(self) -> bytes:
        return PublicKey(self.K).sec(True)

    def fingerprint(self) -> bytes:
        return hash160(self.pub_sec())[:4]

    def child_key(self, index: int) -> HDKey:
        if index >= HARDENED:
            if not self.private:
                raise ValueError("hardened derivation requires a private key")
            data = b"\x00" + self.k.to_bytes(32, "big") + index.to_bytes(4, "big")
        else:
            data = self.pub_sec() + index.to_bytes(4, "big")
        I = hmac.new(self.chain_code, data, hashlib.sha512).digest()
        IL, IR = int.from_bytes(I[:32], "big"), I[32:]
        if self.private:
            return HDKey((IL + self.k) % N, IR, self.depth + 1, self.fingerprint(), index, True)
        return HDKey((IL * G) + self.K, IR, self.depth + 1, self.fingerprint(), index, False)

    def derive_path(self, path: str) -> HDKey:
        node = self
        for part in path.split("/"):
            if part in ("m", "M", ""):
                continue
            hardened = part[-1] in ("'", "h", "H")
            idx = int(part.rstrip("'hH")) + (HARDENED if hardened else 0)
            node = node.child_key(idx)
        return node

    def _serialize(self, version: bytes, key_bytes: bytes) -> str:
        payload = (version + bytes([self.depth]) + self.parent_fp
                   + self.child.to_bytes(4, "big") + self.chain_code + key_bytes)
        return b58check_encode(payload)

    def xprv(self) -> str:
        if not self.private:
            raise ValueError("no private key")
        return self._serialize(VER_MAIN_PRV, b"\x00" + self.k.to_bytes(32, "big"))

    def xpub(self) -> str:
        return self._serialize(VER_MAIN_PUB, self.pub_sec())

    def private_key(self) -> PrivateKey:
        if not self.private:
            raise ValueError("no private key")
        return PrivateKey(self.k)
