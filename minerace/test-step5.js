const Blockchain = require('./blockchain/Blockchain');
const crypto     = require('crypto');

console.log('=== STEP 5 TEST: Mining Rewards ===\n');
const bc = new Blockchain();

function hashOf(index, timestamp, previousHash, transactions, nonce) {
  return crypto.createHash('sha256')
    .update(JSON.stringify({ index, timestamp, previousHash, transactions, nonce }))
    .digest('hex');
}
function mineFor(transactions) {
  const last = bc.getLastBlock();
  const ts = Date.now();
  let nonce = 0, hash = '';
  while (true) {
    hash = hashOf(last.index + 1, ts, last.hash, transactions, nonce);
    if (hash.startsWith('000')) break;
    nonce++;
  }
  return bc.submitBlock({ index: last.index + 1, timestamp: ts, previousHash: last.hash, transactions, nonce, hash });
}

const r1 = mineFor([{ from: 'MINING_REWARD', to: 'miner1', amount: 50, signature: null }]);
console.assert(r1.ok, 'FAIL: valid reward block must be accepted — ' + (r1.error || ''));
console.assert(bc.getBalance('miner1') >= 50, 'FAIL: miner must be credited 50');

const r2 = mineFor([
  { from: 'MINING_REWARD', to: 'miner1', amount: 50, signature: null },
  { from: 'MINING_REWARD', to: 'miner1', amount: 50, signature: null },
]);
console.assert(!r2.ok, 'FAIL: a block with two mining rewards must be rejected');

console.log('✅ Reward credited (miner1 = ' + bc.getBalance('miner1') + '), double reward rejected');
console.log('\n=== STEP 5 TEST PASSED ===');
