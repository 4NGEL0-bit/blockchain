const express    = require('express');
const path       = require('path');
const config     = require('./config');
const Blockchain = require('./blockchain/Blockchain');

const app        = express();
const blockchain = new Blockchain();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/chain',        require('./routes/chain')(blockchain));
app.use('/api',              require('./routes/transactions')(blockchain));
app.use('/api',              require('./routes/mining')(blockchain));
app.use('/api/chat',         require('./routes/chat')(blockchain));

app.listen(config.port, () => {
  console.log(`MineRace running on http://localhost:${config.port}`);
  if (config.botsEnabled) {
    const { startBots } = require('./bots/botMiner');
    startBots(blockchain);
  }
});

module.exports = { app, blockchain };
