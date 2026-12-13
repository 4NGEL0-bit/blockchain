"""Private and public keys: derivation, SEC serialization and WIF."""
from __future__ import annotations

from .base58 import b58check_encode
from .ecc import G, N, P, Point, der, sign
from .hashing import hash160


class PublicKey:
    def __init__(self, point: Point):
        self.point = point

    @classmethod
    def parse(cls, sec: bytes) -> PublicKey:
        """Parse a SEC public key (compressed or uncompressed)."""
        if sec[0] == 4:
            x = int.from_bytes(sec[1:33], "big")
            y = int.from_bytes(sec[33:65], "big")
            return cls(Point(x, y))
        x = int.from_bytes(sec[1:33], "big")
        alpha = (pow(x, 3, P) + 7) % P
        beta = pow(alpha, (P + 1) // 4, P)          # p % 4 == 3, so this is a sqrt
        even = beta if beta % 2 == 0 else P - beta
        odd = P - even
        y = even if sec[0] == 2 else odd
        return cls(Point(x, y))

    def sec(self, compressed: bool = True) -> bytes:
        """SEC serialization: 33 bytes compressed, 65 uncompressed."""
        x, y = self.point.x, self.point.y
        assert x is not None and y is not None
        if compressed:
            return (b"\x02" if y % 2 == 0 else b"\x03") + x.to_bytes(32, "big")
        return b"\x04" + x.to_bytes(32, "big") + y.to_bytes(32, "big")

    def hash160(self, compressed: bool = True) -> bytes:
        return hash160(self.sec(compressed))


class PrivateKey:
    def __init__(self, secret: int):
        self.secret = secret % N
        self.point = self.secret * G

    @property
    def pub(self) -> PublicKey:
        return PublicKey(self.point)

    def wif(self, compressed: bool = True, testnet: bool = False) -> str:
        """Wallet Import Format — Base58Check-encoded private key."""
        prefix = b"\xef" if testnet else b"\x80"
        suffix = b"\x01" if compressed else b""
        return b58check_encode(prefix + self.secret.to_bytes(32, "big") + suffix)

    def sign(self, z: int):
        return sign(self.secret, z)

    def sign_der(self, z: int) -> bytes:
        return der(self.sign(z))
