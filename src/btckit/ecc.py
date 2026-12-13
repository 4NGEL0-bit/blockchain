"""secp256k1 elliptic curve + ECDSA, implemented from scratch.

secp256k1 is the curve y^2 = x^3 + 7 over F_p. Point multiplication d*G maps a
256-bit private key d to a public point. ECDSA signs a message hash with the
private key; anyone can verify it against the public point. k is generated
deterministically (RFC 6979) so signatures are reproducible and leak nothing.
"""
from __future__ import annotations

import hashlib
import hmac

# curve parameters
P = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEFFFFFC2F
N = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141
Gx = 0x79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798
Gy = 0x483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8


def _inv(a: int, m: int) -> int:
    return pow(a, m - 2, m)


class Point:
    """An affine point on secp256k1; (None, None) is the point at infinity."""

    __slots__ = ("x", "y")

    def __init__(self, x: int | None, y: int | None):
        self.x = x
        self.y = y

    def is_inf(self) -> bool:
        return self.x is None

    def __eq__(self, o: object) -> bool:
        return isinstance(o, Point) and self.x == o.x and self.y == o.y

    def __add__(self, o: Point) -> Point:
        if self.is_inf():
            return o
        if o.is_inf():
            return self
        if self.x == o.x and (self.y != o.y or self.y == 0):
            return INF
        if self.x == o.x:
            m = (3 * self.x * self.x) * _inv(2 * self.y, P) % P
        else:
            m = (o.y - self.y) * _inv((o.x - self.x) % P, P) % P
        rx = (m * m - self.x - o.x) % P
        ry = (m * (self.x - rx) - self.y) % P
        return Point(rx, ry)

    def __rmul__(self, k: int) -> Point:
        k %= N
        result = INF
        addend = self
        while k:
            if k & 1:
                result = result + addend
            addend = addend + addend
            k >>= 1
        return result


INF = Point(None, None)
G = Point(Gx, Gy)


def _rfc6979_k(priv: int, z: int) -> int:
    """Deterministic nonce k per RFC 6979 (HMAC-SHA256)."""
    if z > N:
        z -= N
    x = priv.to_bytes(32, "big")
    zb = z.to_bytes(32, "big")
    k = b"\x00" * 32
    v = b"\x01" * 32
    k = hmac.new(k, v + b"\x00" + x + zb, hashlib.sha256).digest()
    v = hmac.new(k, v, hashlib.sha256).digest()
    k = hmac.new(k, v + b"\x01" + x + zb, hashlib.sha256).digest()
    v = hmac.new(k, v, hashlib.sha256).digest()
    while True:
        v = hmac.new(k, v, hashlib.sha256).digest()
        cand = int.from_bytes(v, "big")
        if 1 <= cand < N:
            return cand
        k = hmac.new(k, v + b"\x00", hashlib.sha256).digest()
        v = hmac.new(k, v, hashlib.sha256).digest()


def sign(priv: int, z: int) -> tuple[int, int]:
    """Sign message hash z with private key; returns a low-S (r, s)."""
    k = _rfc6979_k(priv, z)
    r = (k * G).x % N
    s = (z + r * priv) * _inv(k, N) % N
    if s > N // 2:  # BIP62 low-S
        s = N - s
    return (r, s)


def verify(pub: Point, z: int, sig: tuple[int, int]) -> bool:
    r, s = sig
    if not (1 <= r < N and 1 <= s < N):
        return False
    s_inv = _inv(s, N)
    u = z * s_inv % N
    v = r * s_inv % N
    total = (u * G) + (v * pub)
    return (not total.is_inf()) and total.x % N == r


def der(sig: tuple[int, int]) -> bytes:
    """DER-encode a signature (as used in Bitcoin scriptSig / witnesses)."""
    def enc_int(n: int) -> bytes:
        b = n.to_bytes((n.bit_length() + 7) // 8 or 1, "big")
        if b[0] & 0x80:
            b = b"\x00" + b
        return b"\x02" + bytes([len(b)]) + b

    r, s = sig
    body = enc_int(r) + enc_int(s)
    return b"\x30" + bytes([len(body)]) + body
