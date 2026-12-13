"""secp256k1 / ECDSA correctness."""
from btckit.ecc import G, N, der, sign, verify
from btckit.hashing import sha256


def test_sign_verify_and_determinism():
    z = int.from_bytes(sha256(b"message"), "big")
    s1 = sign(7, z)
    s2 = sign(7, z)
    assert s1 == s2                       # RFC 6979 determinism
    assert verify(7 * G, z, s1)
    assert not verify(8 * G, z, s1)       # wrong key rejected


def test_low_s():
    z = int.from_bytes(sha256(b"low-s"), "big")
    _, s = sign(12345, z)
    assert s <= N // 2


def test_der_structure():
    z = int.from_bytes(sha256(b"der"), "big")
    d = der(sign(3, z))
    assert d[0] == 0x30 and d[2] == 0x02
