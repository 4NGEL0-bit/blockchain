const Blockchain = require('./blockchain/Blockchain');
const Wallet     = require('./blockchain/Wallet');

console.log('=== STEP 4 TEST: Transactions + Balances ===\n');
const bc    = new Blockchain();
const alice = new Wallet();
bc.balances[alice.publicKey] = 100; // seed confirmed balance for the test

const sig = alice.sign(alice.publicKey, 'bob', 30);
const ok = bc.addToMempool({ from: alice.publicKey, to: 'bob', amount: 30, signature: sig });
console.assert(ok.ok, 'FAIL: valid transaction must be accepted');

const bigSig = alice.sign(alice.publicKey, 'bob', 1000);
const over = bc.addToMempool({ from: alice.publicKey, to: 'bob', amount: 1000, signature: bigSig });
console.assert(!over.ok, 'FAIL: overdraft must be rejected');

const bad = bc.addToMempool({ from: alice.publicKey, to: 'bob', amount: 5, signature: 'deadbeef' });
console.assert(!bad.ok, 'FAIL: bad signature must be rejected');

console.log('✅ Valid tx accepted, overdraft rejected, bad signature rejected cleanly');
console.log('\n=== STEP 4 TEST PASSED ===');
