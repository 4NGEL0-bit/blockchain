"""Legacy (pre-SegWit) P2PKH transactions: build, serialize, id and sign.

The signing algorithm is the classic SIGHASH_ALL: for the input being signed,
its scriptSig is temporarily replaced with the previous output's scriptPubKey,
all other scriptSigs are emptied, a 4-byte hash-type is appended, and the double
-SHA256 of that serialization is the message the private key signs.
"""
from __future__ import annotations

from dataclasses import dataclass

from .hashing import sha256d
from .keys import PrivateKey
from .script import p2pkh_script_pubkey, p2pkh_script_sig

SIGHASH_ALL = 1


def encode_varint(i: int) -> bytes:
    if i < 0xFD:
        return bytes([i])
    if i < 0x10000:
        return b"\xfd" + i.to_bytes(2, "little")
    if i < 0x100000000:
        return b"\xfe" + i.to_bytes(4, "little")
    return b"\xff" + i.to_bytes(8, "little")


@dataclass
class TxIn:
    prev_txid: str          # big-endian display hex (as shown in explorers)
    prev_index: int
    script_sig: bytes = b""
    sequence: int = 0xFFFFFFFF

    def serialize(self) -> bytes:
        out = bytes.fromhex(self.prev_txid)[::-1]           # little-endian on the wire
        out += self.prev_index.to_bytes(4, "little")
        out += encode_varint(len(self.script_sig)) + self.script_sig
        out += self.sequence.to_bytes(4, "little")
        return out


@dataclass
class TxOut:
    amount: int             # satoshis
    script_pubkey: bytes

    def serialize(self) -> bytes:
        return self.amount.to_bytes(8, "little") + encode_varint(len(self.script_pubkey)) + self.script_pubkey


@dataclass
class Tx:
    tx_ins: list[TxIn]
    tx_outs: list[TxOut]
    version: int = 1
    locktime: int = 0

    def serialize(self) -> bytes:
        out = self.version.to_bytes(4, "little")
        out += encode_varint(len(self.tx_ins))
        for ti in self.tx_ins:
            out += ti.serialize()
        out += encode_varint(len(self.tx_outs))
        for to in self.tx_outs:
            out += to.serialize()
        out += self.locktime.to_bytes(4, "little")
        return out

    def txid(self) -> str:
        return sha256d(self.serialize())[::-1].hex()

    def sig_hash(self, index: int, script_pubkey: bytes) -> int:
        """Legacy SIGHASH_ALL message hash for input `index`."""
        out = self.version.to_bytes(4, "little")
        out += encode_varint(len(self.tx_ins))
        for i, ti in enumerate(self.tx_ins):
            sig = script_pubkey if i == index else b""
            out += TxIn(ti.prev_txid, ti.prev_index, sig, ti.sequence).serialize()
        out += encode_varint(len(self.tx_outs))
        for to in self.tx_outs:
            out += to.serialize()
        out += self.locktime.to_bytes(4, "little")
        out += SIGHASH_ALL.to_bytes(4, "little")
        return int.from_bytes(sha256d(out), "big")

    def sign_input(self, index: int, key: PrivateKey, prev_script_pubkey: bytes) -> None:
        """Sign a P2PKH input in place."""
        z = self.sig_hash(index, prev_script_pubkey)
        der_sig = key.sign_der(z) + bytes([SIGHASH_ALL])
        self.tx_ins[index].script_sig = p2pkh_script_sig(der_sig, key.pub.sec(True))


def p2pkh_output(pubkey_hash: bytes, amount: int) -> TxOut:
    return TxOut(amount, p2pkh_script_pubkey(pubkey_hash))
