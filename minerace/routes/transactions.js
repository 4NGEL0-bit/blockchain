const express = require('express');

module.exports = (blockchain) => {
  const router = express.Router();

  router.post('/transaction', (req, res) => {
    const { from, to, amount, signature } = req.body;
    if (!from || !to || !amount || !signature)
      return res.status(400).json({ error: 'Missing fields' });
    const result = blockchain.addToMempool({ from, to, amount, signature });
    if (!result.ok) return res.status(400).json({ error: result.error });
    res.status(201).json({ message: 'Transaction added to mempool' });
  });

  router.get('/mempool', (req, res) => {
    res.json(blockchain.mempool);
  });

  router.get('/balance/:address', (req, res) => {
    const address = req.params.address;
    res.json({
      confirmed:  blockchain.getBalance(address),
      available:  blockchain.getAvailableBalance(address),
    });
  });

  router.get('/stats', (req, res) => {
    res.json(blockchain.getStats());
  });

  return router;
};
