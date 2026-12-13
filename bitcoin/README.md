# Bitcoin

A from-scratch **Bitcoin toolkit** plus an interactive course and project
showcase. The cryptographic plumbing is implemented directly — secp256k1 /
ECDSA, Base58Check, Bech32 — not hidden behind a library, so every step from a
private key to a spendable address to a mined block is visible and tested
against the canonical Bitcoin test vectors.

## Showcase (open in a browser)

| Page | What it is |
| --- | --- |
| `index.html` | **Course** — interactive Bitcoin course: cryptography, keys & addresses, UTXO transactions, blocks & proof-of-work, consensus, HD wallets, scaling, and a quiz |
| `project.html` | **Project** — the toolkit presented with live demos (address derivation, PoW mining, the mini-chain) and a Reproduce section |

Related: the smart-contract / Ethereum side of blockchain is covered in a
separate repository — **Solidity** (`github.com/4NGEL0-bit/solidity`).

## What `btckit` does (zero runtime dependencies)

- **Keys & addresses** — secp256k1 keypairs, WIF, P2PKH (Base58Check) and native
  SegWit P2WPKH (Bech32); verified against the privkey=1 vectors.
- **ECDSA** — from-scratch signing/verification with RFC 6979 deterministic
  nonces and BIP62 low-S.
- **Transactions** — legacy P2PKH build, serialize, txid and SIGHASH_ALL signing.
- **HD wallets** — BIP39 mnemonics, BIP32 derivation, BIP44 paths; verified
  against the BIP32 vector 1 and BIP39 seed vectors.
- **Mini blockchain** — a UTXO ledger with proof-of-work mining, Merkle roots,
  a mempool, signature-authorised spends and tamper-evidence. Fully offline.

## Layout

```
src/btckit/   the library (ecc, keys, addresses, transaction, bip39, bip32, blockchain, wallet)
tests/        pytest suite, incl. canonical BIP/address vectors
demo.py       runnable showcase (HD wallet + mini-chain)
```

## Quickstart

```bash
pip install -e ".[dev]"
python demo.py        # HD wallet + mini-chain scenario
pytest -q             # run the test suite
ruff check .          # lint
```

Container:

```bash
docker build -t btckit .
docker run --rm btckit
```

---

> Educational toolkit. It constructs mainnet/testnet addresses and transactions
> for learning; do not use it to custody real funds.

G.M.I
