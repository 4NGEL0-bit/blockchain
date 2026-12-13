"""A mini UTXO blockchain with proof-of-work — offline and self-contained.

It mirrors Bitcoin's shape at teaching scale: coins live as unspent outputs
(UTXOs); a transaction consumes UTXOs and creates new ones; spends are authorised
by an ECDSA signature whose public key must hash to the UTXO's address; blocks
commit transactions under a Merkle root and are sealed by finding a nonce whose
double-SHA256 header hash has the required leading zeros. Tampering with any past
transaction changes a block hash and breaks every link after it.
"""
from __future__ import annotations

import json
import time
from dataclasses import asdict, dataclass, field

from .addresses import address_p2pkh
from .ecc import verify
from .hashing import sha256d
from .keys import PrivateKey, PublicKey

COINBASE_REWARD = 50_00000000  # 50 coins, in satoshis
GENESIS_PREV = "0" * 64


def _hash_json(obj) -> str:
    return sha256d(json.dumps(obj, sort_keys=True, separators=(",", ":")).encode()).hex()


@dataclass
class TxInput:
    txid: str
    index: int
    pubkey: str = ""      # SEC-compressed hex of the spender
    signature: str = ""   # r||s hex


@dataclass
class TxOutput:
    address: str
    amount: int


@dataclass
class Transaction:
    inputs: list[TxInput]
    outputs: list[TxOutput]

    def _core(self) -> dict:
        return {
            "inputs": [{"txid": i.txid, "index": i.index} for i in self.inputs],
            "outputs": [{"address": o.address, "amount": o.amount} for o in self.outputs],
        }

    def signing_hash(self) -> int:
        blob = json.dumps(self._core(), sort_keys=True, separators=(",", ":")).encode()
        return int.from_bytes(sha256d(blob), "big")

    def txid(self) -> str:
        full = {"inputs": [asdict(i) for i in self.inputs], "outputs": [asdict(o) for o in self.outputs]}
        return _hash_json(full)

    def is_coinbase(self) -> bool:
        return len(self.inputs) == 1 and self.inputs[0].txid == GENESIS_PREV

    def sign(self, key: PrivateKey) -> None:
        """Single-owner signing: every input is signed by the same key."""
        z = self.signing_hash()
        r, s = key.sign(z)
        sig = f"{r:064x}{s:064x}"
        sec = key.pub.sec(True).hex()
        for i in self.inputs:
            i.pubkey = sec
            i.signature = sig


@dataclass
class Block:
    index: int
    prev_hash: str
    transactions: list[Transaction]
    timestamp: float = field(default_factory=lambda: time.time())
    nonce: int = 0
    difficulty: int = 3   # required leading hex zeros in the block hash

    def merkle_root(self) -> str:
        ids = [t.txid() for t in self.transactions] or [GENESIS_PREV]
        while len(ids) > 1:
            if len(ids) % 2:
                ids.append(ids[-1])
            ids = [sha256d(bytes.fromhex(ids[i]) + bytes.fromhex(ids[i + 1])).hex()
                   for i in range(0, len(ids), 2)]
        return ids[0]

    def header(self) -> dict:
        return {"index": self.index, "prev": self.prev_hash, "merkle": self.merkle_root(),
                "timestamp": self.timestamp, "nonce": self.nonce, "difficulty": self.difficulty}

    def hash(self) -> str:
        return _hash_json(self.header())

    def mine(self) -> int:
        prefix = "0" * self.difficulty
        self.nonce = 0
        while not self.hash().startswith(prefix):
            self.nonce += 1
        return self.nonce


class Blockchain:
    def __init__(self, difficulty: int = 3):
        self.difficulty = difficulty
        self.chain: list[Block] = []
        self.mempool: list[Transaction] = []
        self.utxos: dict[tuple[str, int], TxOutput] = {}
        genesis = Block(0, GENESIS_PREV, [], difficulty=difficulty)
        genesis.mine()
        self.chain.append(genesis)

    @property
    def tip(self) -> Block:
        return self.chain[-1]

    def balance(self, address: str) -> int:
        return sum(o.amount for (k), o in self.utxos.items() if o.address == address)

    def validate_tx(self, tx: Transaction) -> bool:
        if tx.is_coinbase():
            return True
        z = tx.signing_hash()
        total_in = 0
        for i in tx.inputs:
            utxo = self.utxos.get((i.txid, i.index))
            if utxo is None:
                return False
            pub = PublicKey.parse(bytes.fromhex(i.pubkey))
            if address_p2pkh(pub) != utxo.address:
                return False
            r = int(i.signature[:64], 16)
            s = int(i.signature[64:], 16)
            if not verify(pub.point, z, (r, s)):
                return False
            total_in += utxo.amount
        return total_in >= sum(o.amount for o in tx.outputs)

    def add_transaction(self, tx: Transaction) -> bool:
        if not self.validate_tx(tx):
            return False
        self.mempool.append(tx)
        return True

    def _apply(self, tx: Transaction) -> None:
        for i in tx.inputs:
            self.utxos.pop((i.txid, i.index), None)
        for idx, o in enumerate(tx.outputs):
            self.utxos[(tx.txid(), idx)] = o

    def mine_block(self, miner_address: str) -> Block:
        valid: list[Transaction] = []
        fees = 0
        for tx in self.mempool:
            if self.validate_tx(tx):
                fee = (sum(self.utxos[(i.txid, i.index)].amount for i in tx.inputs)
                       - sum(o.amount for o in tx.outputs))
                fees += fee
                valid.append(tx)
        coinbase = Transaction([TxInput(GENESIS_PREV, 0)], [TxOutput(miner_address, COINBASE_REWARD + fees)])
        txs = [coinbase] + valid
        block = Block(len(self.chain), self.tip.hash(), txs, difficulty=self.difficulty)
        block.mine()
        for tx in txs:
            self._apply(tx)
        self.chain.append(block)
        self.mempool = []
        return block

    def is_valid(self) -> bool:
        prefix = "0" * self.difficulty
        for n in range(1, len(self.chain)):
            if self.chain[n].prev_hash != self.chain[n - 1].hash():
                return False
            if not self.chain[n].hash().startswith(prefix):
                return False
        return True
