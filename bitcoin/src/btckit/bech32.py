"""Bech32 / Bech32m (BIP173 / BIP350) — native SegWit address encoding.

Reference implementation adapted from the BIP173 spec. Used for v0 (P2WPKH /
P2WSH, Bech32) and v1+ (Taproot, Bech32m) witness programs.
"""
from __future__ import annotations

CHARSET = "qpzry9x8gf2tvdw0s3jn54khce6mua7l"
BECH32 = 1
BECH32M = 0x2BC830A3


def _polymod(values: list[int]) -> int:
    generator = [0x3B6A57B2, 0x26508E6D, 0x1EA119FA, 0x3D4233DD, 0x2A1462B3]
    chk = 1
    for v in values:
        b = chk >> 25
        chk = (chk & 0x1FFFFFF) << 5 ^ v
        for i in range(5):
            chk ^= generator[i] if ((b >> i) & 1) else 0
    return chk


def _hrp_expand(hrp: str) -> list[int]:
    return [ord(x) >> 5 for x in hrp] + [0] + [ord(x) & 31 for x in hrp]


def _create_checksum(hrp: str, data: list[int], spec: int) -> list[int]:
    values = _hrp_expand(hrp) + data
    const = BECH32M if spec == BECH32M else BECH32
    polymod = _polymod(values + [0, 0, 0, 0, 0, 0]) ^ const
    return [(polymod >> 5 * (5 - i)) & 31 for i in range(6)]


def _verify_checksum(hrp: str, data: list[int]) -> int | None:
    chk = _polymod(_hrp_expand(hrp) + data)
    if chk == BECH32:
        return BECH32
    if chk == BECH32M:
        return BECH32M
    return None


def bech32_encode(hrp: str, data: list[int], spec: int = BECH32) -> str:
    combined = data + _create_checksum(hrp, data, spec)
    return hrp + "1" + "".join(CHARSET[d] for d in combined)


def bech32_decode(bech: str) -> tuple[str | None, list[int] | None, int | None]:
    if any(ord(x) < 33 or ord(x) > 126 for x in bech):
        return (None, None, None)
    if bech.lower() != bech and bech.upper() != bech:
        return (None, None, None)
    bech = bech.lower()
    pos = bech.rfind("1")
    if pos < 1 or pos + 7 > len(bech) or len(bech) > 90:
        return (None, None, None)
    if any(x not in CHARSET for x in bech[pos + 1:]):
        return (None, None, None)
    hrp = bech[:pos]
    data = [CHARSET.find(x) for x in bech[pos + 1:]]
    spec = _verify_checksum(hrp, data)
    if spec is None:
        return (None, None, None)
    return (hrp, data[:-6], spec)


def convertbits(data: bytes, frombits: int, tobits: int, pad: bool = True) -> list[int] | None:
    acc = 0
    bits = 0
    ret: list[int] = []
    maxv = (1 << tobits) - 1
    for value in data:
        if value < 0 or (value >> frombits):
            return None
        acc = (acc << frombits) | value
        bits += frombits
        while bits >= tobits:
            bits -= tobits
            ret.append((acc >> bits) & maxv)
    if pad and bits:
        ret.append((acc << (tobits - bits)) & maxv)
    elif bits >= frombits or ((acc << (tobits - bits)) & maxv):
        return None
    return ret


def encode_segwit(hrp: str, witver: int, witprog: bytes) -> str:
    """Encode a SegWit address. witver 0 -> Bech32, 1+ -> Bech32m."""
    spec = BECH32 if witver == 0 else BECH32M
    data = convertbits(witprog, 8, 5)
    assert data is not None
    return bech32_encode(hrp, [witver] + data, spec)


def decode_segwit(hrp: str, addr: str) -> tuple[int | None, bytes | None]:
    hrpgot, data, spec = bech32_decode(addr)
    if hrpgot != hrp or data is None:
        return (None, None)
    decoded = convertbits(bytes(data[1:]), 5, 8, False)
    if decoded is None or len(decoded) < 2 or len(decoded) > 40:
        return (None, None)
    witver = data[0]
    if witver > 16:
        return (None, None)
    if witver == 0 and spec != BECH32:
        return (None, None)
    if witver != 0 and spec != BECH32M:
        return (None, None)
    return (witver, bytes(decoded))
