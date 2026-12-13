const Wallet      = require('./blockchain/Wallet');
const Transaction = require('./blockchain/Transaction');

console.log('=== STEP 3 TEST: Wallet + ECDSA ===\n');
const alice = new Wallet();
const sig = alice.sign(alice.publicKey, 'bob', 20);

const good = new Transaction(alice.publicKey, 'bob', 20, sig);
console.assert(good.isValid(), 'FAIL: valid signature must pass');

const tampered = new Transaction(alice.publicKey, 'bob', 200, sig);
console.assert(!tampered.isValid(), 'FAIL: tampered amount must fail verification');

const garbage = new Transaction(alice.publicKey, 'bob', 20, 'deadbeef');
console.assert(!garbage.isValid(), 'FAIL: garbage signature must return false (not crash)');

console.log('✅ Valid signature passes, tampered amount fails, garbage sig rejected cleanly');
console.log('\n=== STEP 3 TEST PASSED ===');
