const express = require('express');

function buildChainContext(blockchain) {
  const stats = blockchain.getStats();
  const last5 = blockchain.chain.slice(-5).reverse();

  let ctx = `Blockchain Status:\n`;
  ctx += `- Block height: ${stats.blockHeight}\n`;
  ctx += `- Difficulty: ${stats.difficulty}\n`;
  ctx += `- Chain valid: ${stats.chainValid ? 'yes' : 'NO - TAMPERED'}\n\n`;

  ctx += `Balances:\n`;
  for (const [addr, bal] of Object.entries(blockchain.balances)) {
    const short = addr.length > 20 ? addr.slice(0, 10) + '...' + addr.slice(-6) : addr;
    ctx += `- ${short}: ${bal} coins\n`;
  }

  ctx += `\nLast ${last5.length} blocks:\n`;
  for (const b of last5) {
    const reward = b.transactions.find(t => t.from === 'MINING_REWARD');
    const miner  = reward ? reward.to.slice(0, 10) + '...' : 'unknown';
    const txCount = b.transactions.filter(t => t.from !== 'MINING_REWARD').length;
    ctx += `- Block ${b.index}: mined by ${miner}, ${txCount} user tx(s)\n`;
  }

  if (blockchain.mempool.length > 0)
    ctx += `\nMempool: ${blockchain.mempool.length} pending tx(s)\n`;

  return ctx;
}

module.exports = (blockchain) => {
  const router = express.Router();

  router.post('/', async (req, res) => {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Missing message' });

    const context = buildChainContext(blockchain);
    const OLLAMA = process.env.OLLAMA_HOST || 'http://localhost:11434';

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch(`${OLLAMA}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model: 'llama3.2',
          prompt: `You are an assistant for a blockchain called MineRace. Here is the current chain state:\n\n${context}\n\nAnswer based on this data only. Be concise.\n\nQuestion: ${message}`,
          stream: false,
        }),
      });

      clearTimeout(timeout);
      const data = await response.json();
      res.json({ reply: data.response });

    } catch (err) {
      clearTimeout(timeout);
      res.json({
        reply: 'AI unavailable.',
        hint: 'Run: docker exec minerace-ollama-1 ollama pull llama3.2',
      });
    }
  });

  return router;
};
