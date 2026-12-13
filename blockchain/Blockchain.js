const fs   = require('fs');
const path = require('path');
const Block       = require('./Block');
const Transaction = require('./Transaction');
const { difficulty, miningReward } = require('../config');

const BLOCKS_DIR = path.join(__dirname, '../data/blocks');

class Blockchain {
  constructor() {
    this.chain   = [];
    this.mempool = [];
    this.balances = {};
    fs.mkdirSync(BLOCKS_DIR, { recursive: true });
    this._loadFromDisk();
    if (this.chain.length === 0) this._createGenesis();
  }

  _loadFromDisk() {
    const files = fs.readdirSync(BLOCKS_DIR)
      .filter(f => f.endsWith('.json'))
      .sort((a, b) => {
        const ai = parseInt(a.replace('block-','').replace('.json',''));
        const bi = parseInt(b.replace('block-','').replace('.json',''));
        return ai - bi;
      });
    for (const f of files) {
      const raw = JSON.parse(fs.readFileSync(path.join(BLOCKS_DIR, f)));
      const b = new Block(raw.index, raw.timestamp, raw.previousHash, raw.transactions, raw.nonce);
      b.hash = raw.hash;
      this.chain.push(b);
      this._applyBlock(b);
    }
  }

  _saveToDisk(block) {
    const filePath = path.join(BLOCKS_DIR, `block-${block.index}.json`);
    fs.writeFileSync(filePath, JSON.stringify(block, null, 2));
  }

  _createGenesis() {
    const genesis = new Block(0, Date.now(), '0'.repeat(64), [], 0);
    genesis.hash = genesis.computeHash();
    this.chain.push(genesis);
    this._saveToDisk(genesis);
  }

  _applyBlock(block) {
    for (const tx of block.transactions) {
      if (tx.from !== 'MINING_REWARD') {
        this.balances[tx.from] = (this.balances[tx.from] || 0) - tx.amount;
      }
      this.balances[tx.to] = (this.balances[tx.to] || 0) + tx.amount;
    }
  }

  getLastBlock() {
    return this.chain[this.chain.length - 1];
  }

  getBalance(address) {
    return this.balances[address] || 0;
  }

  getAvailableBalance(address) {
    const confirmed = this.getBalance(address);
    const pending = this.mempool
      .filter(tx => tx.from === address)
      .reduce((sum, tx) => sum + tx.amount, 0);
    return confirmed - pending;
  }

  addToMempool(tx) {
    const t = new Transaction(tx.from, tx.to, tx.amount, tx.signature);
    if (!t.isValid()) return { ok: false, error: 'Invalid signature' };
    const avail = this.getAvailableBalance(tx.from);
    if (avail < tx.amount)
      return { ok: false, error: `Insufficient balance (have: ${avail}, need: ${tx.amount})` };
    this.mempool.push(tx);
    return { ok: true };
  }

  submitBlock(blockData) {
    const last = this.getLastBlock();

    if (blockData.index !== last.index + 1)
      return { ok: false, error: `Block ${blockData.index} already mined` };

    if (blockData.previousHash !== last.hash)
      return { ok: false, error: `Invalid previousHash` };

    const target = '0'.repeat(difficulty);
    if (!blockData.hash.startsWith(target))
      return { ok: false, error: 'Invalid proof of work' };

    const b = new Block(
      blockData.index, blockData.timestamp,
      blockData.previousHash, blockData.transactions, blockData.nonce
    );
    b.hash = b.computeHash();
    if (b.hash !== blockData.hash)
      return { ok: false, error: 'Hash mismatch' };

    const rewards = blockData.transactions.filter(t => t.from === 'MINING_REWARD');
    if (rewards.length !== 1 || rewards[0].amount !== miningReward)
      return { ok: false, error: 'Invalid mining reward' };

    for (const tx of blockData.transactions) {
      if (tx.from === 'MINING_REWARD') continue;
      const t = new Transaction(tx.from, tx.to, tx.amount, tx.signature);
      if (!t.isValid()) return { ok: false, error: `Invalid tx signature` };
      if (this.getBalance(tx.from) < tx.amount)
        return { ok: false, error: `Insufficient balance for tx` };
    }

    this.chain.push(b);
    this._applyBlock(b);
    this._saveToDisk(b);
    this.mempool = this.mempool.filter(
      mt => !blockData.transactions.find(bt => bt.signature === mt.signature)
    );

    return { ok: true, miner: rewards[0].to };
  }

  isValid() {
    for (let i = 1; i < this.chain.length; i++) {
      const cur  = this.chain[i];
      const prev = this.chain[i - 1];
      if (cur.hash !== cur.computeHash()) return false;
      if (cur.previousHash !== prev.hash) return false;
    }
    return true;
  }

  getStats() {
    const miners = {};
    for (const b of this.chain) {
      const reward = b.transactions.find(t => t.from === 'MINING_REWARD');
      if (reward) {
        miners[reward.to] = miners[reward.to] || { blocksMined: 0, earnings: 0 };
        miners[reward.to].blocksMined++;
        miners[reward.to].earnings += reward.amount;
      }
    }
    return {
      blockHeight: this.chain.length - 1,
      difficulty,
      chainValid: this.isValid(),
      miners: Object.entries(miners).map(([address, s]) => ({ address, ...s })),
      mempool: { pending: this.mempool.length },
    };
  }
}

module.exports = Blockchain;
