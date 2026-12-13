const express = require('express');
const { difficulty } = require('../config');

module.exports = (blockchain) => {
  const router = express.Router();

  router.get('/challenge', (req, res) => {
    const last = blockchain.getLastBlock();
    res.json({
      blockIndex:   last.index + 1,
      previousHash: last.hash,
      difficulty,
      pendingTxs:   blockchain.mempool,
    });
  });

  router.post('/submitBlock', (req, res) => {
    const result = blockchain.submitBlock(req.body);
    if (!result.ok) {
      const status = result.error.includes('already mined') ? 409 : 400;
      return res.status(status).json({ error: result.error });
    }
    res.status(201).json({
      message: `Block ${req.body.index} accepted`,
      miner: result.miner,
    });
  });

  return router;
};
