"""btckit — a from-scratch Bitcoin toolkit.

Keys and addresses, transactions, HD wallets (BIP32/39/44) and a mini
UTXO + proof-of-work blockchain, built on a from-scratch secp256k1 / ECDSA core.
Educational and defensible: the cryptographic plumbing is visible, not hidden
behind a library.
"""
from .addresses import address_p2pkh, address_p2wpkh
from .hashing import hash160, sha256, sha256d
from .keys import PrivateKey, PublicKey

__all__ = [
    "PrivateKey",
    "PublicKey",
    "address_p2pkh",
    "address_p2wpkh",
    "hash160",
    "sha256",
    "sha256d",
]
