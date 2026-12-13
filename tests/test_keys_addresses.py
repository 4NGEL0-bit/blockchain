"""Address/key tests against canonical Bitcoin vectors (private key = 1)."""
from btckit.addresses import address_p2pkh, address_p2wpkh
from btckit.base58 import b58check_decode, b58check_encode
from btckit.keys import PrivateKey, PublicKey


def test_privkey1_vectors():
    pk = PrivateKey(1)
    assert pk.pub.sec(True).hex() == "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798"
    assert pk.pub.hash160(True).hex() == "751e76e8199196d454941c45d1b3a323f1433bd6"
    assert address_p2pkh(pk.pub) == "1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH"
    assert address_p2wpkh(pk.pub) == "bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4"


def test_wif_compressed_mainnet():
    w = PrivateKey(1).wif(True)
    assert len(w) == 52 and w[0] in ("K", "L")


def test_pubkey_parse_roundtrip():
    pk = PrivateKey(0xC0FFEE)
    assert PublicKey.parse(pk.pub.sec(True)).point == pk.point
    assert PublicKey.parse(pk.pub.sec(False)).point == pk.point


def test_base58check_roundtrip_and_checksum():
    import pytest
    payload = b"\x00" + bytes(20)
    assert b58check_decode(b58check_encode(payload)) == payload
    with pytest.raises(ValueError):
        b58check_decode(b58check_encode(payload)[:-1] + ("1" if b58check_encode(payload)[-1] != "1" else "2"))
