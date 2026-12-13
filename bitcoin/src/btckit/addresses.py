"""Address encodings: legacy P2PKH (Base58Check) and native SegWit P2WPKH (Bech32)."""
from __future__ import annotations

from .base58 import b58check_encode
from .bech32 import encode_segwit
from .keys import PublicKey


def p2pkh_from_hash(pubkey_hash: bytes, testnet: bool = False) -> str:
    version = b"\x6f" if testnet else b"\x00"
    return b58check_encode(version + pubkey_hash)


def p2wpkh_from_hash(pubkey_hash: bytes, testnet: bool = False) -> str:
    hrp = "tb" if testnet else "bc"
    return encode_segwit(hrp, 0, pubkey_hash)


def address_p2pkh(pub: PublicKey, compressed: bool = True, testnet: bool = False) -> str:
    return p2pkh_from_hash(pub.hash160(compressed), testnet)


def address_p2wpkh(pub: PublicKey, testnet: bool = False) -> str:
    # SegWit always uses the compressed public key.
    return p2wpkh_from_hash(pub.hash160(True), testnet)
