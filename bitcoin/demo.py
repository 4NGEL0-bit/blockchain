"""Runnable showcase: `python demo.py` (needs src on the path, e.g. `pip install -e .`).

Prints an HD wallet and runs a small mini-chain scenario end to end.
"""
from btckit.addresses import address_p2pkh
from btckit.blockchain import Blockchain, Transaction, TxInput, TxOutput
from btckit.keys import PrivateKey
from btckit.wallet import Wallet


def main() -> None:
    print("== HD wallet (BIP39/32/44) ==")
    w = Wallet()
    print("mnemonic:", w.mnemonic)
    for i in range(3):
        print(f"  m/44'/0'/0'/0/{i}  ->  {w.address(i)}")

    print("\n== mini UTXO blockchain (proof-of-work) ==")
    alice, bob = PrivateKey(1001), PrivateKey(2002)
    a, b = address_p2pkh(alice.pub), address_p2pkh(bob.pub)
    bc = Blockchain(difficulty=4)
    blk = bc.mine_block(a)
    print(f"Alice mined block #{blk.index} (nonce {blk.nonce}) -> balance {bc.balance(a) / 1e8} coins")

    cb = next(k[0] for k, o in bc.utxos.items() if o.address == a)
    tx = Transaction([TxInput(cb, 0)], [TxOutput(b, 30_00000000), TxOutput(a, 1990000000)])
    tx.sign(alice)
    bc.add_transaction(tx)
    bc.mine_block(a)
    print(f"Alice -> Bob 30 (fee 0.1).  Alice {bc.balance(a) / 1e8}  |  Bob {bc.balance(b) / 1e8}")
    print("chain valid:", bc.is_valid(), "| height:", len(bc.chain))


if __name__ == "__main__":
    main()
