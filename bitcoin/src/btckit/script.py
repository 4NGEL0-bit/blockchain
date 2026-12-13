"""Minimal Bitcoin Script helpers (enough for P2PKH)."""
from __future__ import annotations

OP_DUP = 0x76
OP_HASH160 = 0xA9
OP_EQUALVERIFY = 0x88
OP_CHECKSIG = 0xAC


def push(data: bytes) -> bytes:
    """Encode a single data push (small-push form only, len < 0x4c)."""
    assert len(data) < 0x4C, "use OP_PUSHDATA for larger pushes"
    return bytes([len(data)]) + data


def p2pkh_script_pubkey(pubkey_hash: bytes) -> bytes:
    """OP_DUP OP_HASH160 <20-byte hash> OP_EQUALVERIFY OP_CHECKSIG."""
    return bytes([OP_DUP, OP_HASH160]) + push(pubkey_hash) + bytes([OP_EQUALVERIFY, OP_CHECKSIG])


def p2pkh_script_sig(der_sig_with_hashtype: bytes, sec_pubkey: bytes) -> bytes:
    return push(der_sig_with_hashtype) + push(sec_pubkey)
