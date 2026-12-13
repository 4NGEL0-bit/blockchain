const express = require('express');

module.exports = (blockchain) => {
  const router = express.Router();

  router.get('/', (req, res) => {
    res.json(blockchain.chain);
  });

  router.get('/:index', (req, res) => {
    const index = parseInt(req.params.index);
    const block = blockchain.chain[index];
    if (!block) return res.status(404).json({ error: 'Block not found' });
    res.json(block);
  });

  return router;
};
