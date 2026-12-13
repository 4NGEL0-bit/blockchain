const crypto = require('crypto');

const BASE = 'http://localhost:3000';

function computeHash(index, timestamp, previousHash, transactions, nonce) {
  const data = JSON.stringify({ index, timestamp, previousHash, transactions, nonce });
  return crypto.createHash('sha256').update(data).digest('hex');
}

async function mine() {
  try {
    const ch = await fetch(`${BASE}/api/challenge`).then(r => r.json());
    const { blockIndex, previousHash, difficulty, pendingTxs } = ch;
    const target = '0'.repeat(difficulty);
    const ts = Date.now();

    const transactions = [
      ...pendingTxs,
      { from: 'MINING_REWARD', to: 'MyBot', amount: 50, signature: null },
    ];

    let nonce = 0;
    let hash = '';
    while (true) {
      hash = computeHash(blockIndex, ts, previousHash, transactions, nonce);
      if (hash.startsWith(target)) break;
      nonce++;
    }

    const res = await fetch(`${BASE}/api/submitBlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ index: blockIndex, timestamp: ts, previousHash, transactions, nonce, hash }),
    });
    const data = await res.json();
    console.log(`[MyBot] Block ${blockIndex}: ${data.message || data.error} (nonce: ${nonce})`);
  } catch (e) {
    console.error('[MyBot] Error:', e.message);
  }
  setTimeout(mine, 100);
}

console.log('[MyBot] Starting...');
mine();
