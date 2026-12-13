const fs   = require('fs');
const path = require('path');
const Blockchain = require('./blockchain/Blockchain');

console.log('=== STEP 1 TEST: Block + Chain ===\n');
const bc = new Blockchain();
const genesis = bc.chain[0];
console.assert(genesis.index === 0, 'FAIL: genesis index must be 0');
console.assert(genesis.hash.length === 64, 'FAIL: hash must be 64 hex chars');
const file = path.join(__dirname, 'data/blocks/block-0.json');
console.assert(fs.existsSync(file), 'FAIL: genesis must be persisted to disk');
console.log(`✅ Genesis created, hash ${genesis.hash.length} chars, file exists on disk`);
console.log('\n=== STEP 1 TEST PASSED ===');
