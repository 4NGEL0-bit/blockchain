const Block = require('./blockchain/Block');

console.log('=== STEP 2 TEST: Proof of Work ===\n');
const txs = [{ from: 'MINING_REWARD', to: 'miner', amount: 50, signature: null }];
const b = new Block(1, Date.now(), '0'.repeat(64), txs, 0);
b.mineBlock(3);
console.assert(b.hash.startsWith('000'), 'FAIL: hash must start with 000 (difficulty 3)');
console.assert(b.nonce > 0, 'FAIL: nonce must be > 0');
console.assert(b.computeHash() === b.hash, 'FAIL: recomputed hash must match');
console.log(`✅ Mined block: hash ${b.hash.slice(0, 12)}..., nonce ${b.nonce}, recompute matches`);
console.log('\n=== STEP 2 TEST PASSED ===');
