"""Legacy P2PKH transaction build + sign + verify."""
from btckit.ecc import verify
from btckit.keys import PrivateKey
from btckit.script import p2pkh_script_pubkey
from btckit.transaction import Tx, TxIn, p2pkh_output


def _parse_der(b):
    assert b[0] == 0x30
    body = b[2:2 + b[1]]
    rl = body[1]
    r = int.from_bytes(body[2:2 + rl], "big")
    s = int.from_bytes(body[4 + rl:4 + rl + body[3 + rl]], "big")
    return (r, s)


def test_sign_input_produces_valid_signature():
    key = PrivateKey(12345)
    spk = p2pkh_script_pubkey(key.pub.hash160(True))
    tx = Tx(tx_ins=[TxIn("0" * 64, 0)], tx_outs=[p2pkh_output(key.pub.hash160(True), 90000)])
    z = tx.sig_hash(0, spk)
    tx.sign_input(0, key, spk)
    ss = tx.tx_ins[0].script_sig
    der_sig = ss[1:1 + ss[0]]
    sec = ss[2 + ss[0]:]
    assert der_sig[-1] == 1                      # SIGHASH_ALL
    assert sec == key.pub.sec(True)
    assert verify(key.point, z, _parse_der(der_sig[:-1]))


def test_txid_and_determinism():
    key = PrivateKey(7)
    spk = p2pkh_script_pubkey(key.pub.hash160(True))
    a = Tx(tx_ins=[TxIn("0" * 64, 0)], tx_outs=[p2pkh_output(key.pub.hash160(True), 1000)])
    b = Tx(tx_ins=[TxIn("0" * 64, 0)], tx_outs=[p2pkh_output(key.pub.hash160(True), 1000)])
    a.sign_input(0, key, spk)
    b.sign_input(0, key, spk)
    assert a.serialize() == b.serialize()
    assert len(a.txid()) == 64
