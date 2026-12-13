const crypto = require('crypto');
const Block  = require('../blockchain/Block');
const config = require('../config');

function computeHash(index, timestamp, previousHash, transactions, nonce) {
  const data = JSON.stringify({ index, timestamp, previousHash, transactions, nonce });
  return crypto.createHash('sha256').update(data).digest('hex');
}

function mine(botName, blockchain) {
  const last    = blockchain.getLastBlock();
  const index   = last.index + 1;
  const prevHash = last.hash;
  const target  = '0'.repeat(config.difficulty);
  const ts      = Date.now();

  const transactions = [
    { from: 'MINING_REWARD', to: botName, amount: config.miningReward, signature: null },
  ];

  if (config.botsIncludeTxs && blockchain.mempool.length > 0) {
    transactions.unshift(...blockchain.mempool.slice(0, 5));
  }

  let nonce = 0;
  let hash  = '';

  while (true) {
    hash = computeHash(index, ts, prevHash, transactions, nonce);
    if (hash.startsWith(target)) break;
    nonce++;
  }

  const result = blockchain.submitBlock({
    index, timestamp: ts, previousHash: prevHash,
    transactions, nonce, hash,
  });

  if (result.ok) {
    console.log(`[${botName}] Mined block ${index} (nonce: ${nonce})`);
  }
}

function startBots(blockchain) {
  for (const bot of config.bots) {
    setInterval(() => mine(bot.name, blockchain), bot.intervalMs);
    console.log(`[BOT] ${bot.name} started (every ${bot.intervalMs}ms)`);
  }
}

module.exports = { startBots };
