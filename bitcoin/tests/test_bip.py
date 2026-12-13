"""BIP39 / BIP32 against the standard test vectors."""
from btckit.bip32 import HDKey
from btckit.bip39 import generate_mnemonic, mnemonic_to_seed, validate_mnemonic

VEC_SEED = bytes.fromhex("000102030405060708090a0b0c0d0e0f")
VEC_XPRV = "xprv9s21ZrQH143K3QTDL4LXw2F7HEK3wJUD2nW2nRk4stbPy6cq3jPPqjiChkVvvNKmPGJxWUtg6LnF5kejMRNNU3TGtRBeJgk33yuGBxrMPHi"
VEC_M0H = "xprv9uHRZZhk6KAJC1avXpDAp4MDc3sQKNxDiPvvkX8Br5ngLNv1TxvUxt4cV1rGL5hj6KCesnDYUhd7oWgT11eZG7XnxHrnYeSvkzY7d2bhkJ7"


def test_bip39_vector():
    m = generate_mnemonic(entropy=bytes(16))
    assert m == "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about"
    assert validate_mnemonic(m)
    assert not validate_mnemonic(m + " zoo")
    seed = mnemonic_to_seed(m, "TREZOR").hex()
    assert seed == ("c55257c360c07c72029aebc1b53c05ed0362ada38ead3e3e9efa3708e5349553"
                    "1f09a6987599d18264c1e1c92f2cf141630c7a3c4ab7c81b2f001698e7463b04")


def test_bip32_vector():
    mk = HDKey.from_seed(VEC_SEED)
    assert mk.xprv() == VEC_XPRV
    assert mk.derive_path("m/0'").xprv() == VEC_M0H


def test_bip44_address_derivation():
    mk = HDKey.from_seed(VEC_SEED)
    from btckit.addresses import address_p2wpkh
    addr = address_p2wpkh(mk.derive_path("m/44'/0'/0'/0/0").private_key().pub)
    assert addr.startswith("bc1q")
