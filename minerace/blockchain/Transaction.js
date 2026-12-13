const crypto = require('crypto');
const EC = require('elliptic').ec;
const ec = new EC('secp256k1');

class Transaction {
  constructor(from, to, amount, signature = null) {
    this.from = from;
    this.to = to;
    this.amount = amount;
    this.signature = signature;
  }

  static hash(from, to, amount) {
    return crypto.createHash('sha256')
      .update(`${from}${to}${amount}`)
      .digest('hex');
  }

  isValid() {
    if (this.from === 'MINING_REWARD') return true;
    if (!this.signature) return false;
    try {
      const key = ec.keyFromPublic(this.from, 'hex');
      const h = Transaction.hash(this.from, this.to, this.amount);
      return key.verify(h, this.signature);
    } catch (e) {
      return false;
    }
  }
}

module.exports = Transaction;
