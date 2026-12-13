"""Mini UTXO blockchain: mining, balances, authorisation, tamper-evidence."""
from btckit.addresses import address_p2pkh
from btckit.blockchain import Blockchain, Transaction, TxInput, TxOutput
from btckit.keys import PrivateKey

ALICE, BOB = PrivateKey(1001), PrivateKey(2002)
A, B = address_p2pkh(ALICE.pub), address_p2pkh(BOB.pub)


def _chain_with_alice_mined():
    bc = Blockchain(difficulty=2)
    bc.mine_block(A)
    return bc


def test_pow_and_reward():
    bc = _chain_with_alice_mined()
    assert bc.tip.hash().startswith("00")
    assert bc.balance(A) == 50_00000000


def test_spend_updates_balances():
    bc = _chain_with_alice_mined()
    cb = next(k[0] for k, o in bc.utxos.items() if o.address == A)
    tx = Transaction([TxInput(cb, 0)], [TxOutput(B, 30_00000000), TxOutput(A, 1990000000)])
    tx.sign(ALICE)
    assert bc.add_transaction(tx)
    bc.mine_block(A)
    assert bc.balance(B) == 30_00000000
    assert bc.is_valid()


def test_forgery_rejected():
    bc = _chain_with_alice_mined()
    utxo = next(k for k, o in bc.utxos.items() if o.address == A)
    bad = Transaction([TxInput(utxo[0], utxo[1])], [TxOutput(B, 100000000)])
    bad.sign(BOB)                         # Bob can't spend Alice's UTXO
    assert not bc.add_transaction(bad)


def test_tamper_detected():
    bc = _chain_with_alice_mined()
    bc.chain[1].transactions[0].outputs[0].amount = 999_00000000
    assert not bc.is_valid()
