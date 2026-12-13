const EC = require('elliptic').ec;
const ec = new EC('secp256k1');
const crypto = require('crypto');

class Wallet {
  constructor() {
    this.keyPair = ec.genKeyPair();
    this.publicKey  = this.keyPair.getPublic('hex');
    this.privateKey = this.keyPair.getPrivate('hex');
  }

  sign(from, to, amount) {
    const h = crypto.createHash('sha256')
      .update(`${from}${to}${amount}`)
      .digest('hex');
    return this.keyPair.sign(h).toDER('hex');
  }

  static fromPrivate(privateKeyHex) {
    const w = new Wallet();
    w.keyPair   = ec.keyFromPrivate(privateKeyHex, 'hex');
    w.publicKey  = w.keyPair.getPublic('hex');
    w.privateKey = privateKeyHex;
    return w;
  }
}

module.exports = Wallet;
