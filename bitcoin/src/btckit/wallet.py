"""A thin HD-wallet convenience layer over BIP39/BIP32 (BIP44 paths)."""
from __future__ import annotations

from .addresses import address_p2wpkh
from .bip32 import HDKey
from .bip39 import generate_mnemonic, mnemonic_to_seed
from .keys import PrivateKey


class Wallet:
    def __init__(self, mnemonic: str | None = None, passphrase: str = "", testnet: bool = False):
        self.mnemonic = mnemonic or generate_mnemonic()
        self.testnet = testnet
        self.master = HDKey.from_seed(mnemonic_to_seed(self.mnemonic, passphrase))

    def _coin(self) -> int:
        return 1 if self.testnet else 0

    def key(self, index: int = 0, account: int = 0, change: int = 0) -> PrivateKey:
        path = f"m/44'/{self._coin()}'/{account}'/{change}/{index}"
        return self.master.derive_path(path).private_key()

    def address(self, index: int = 0, account: int = 0, change: int = 0) -> str:
        return address_p2wpkh(self.key(index, account, change).pub, testnet=self.testnet)
