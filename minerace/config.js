module.exports = {
  difficulty: 3,
  miningReward: 50,
  port: 3000,
  bots: [
    { name: 'Bot-Paris',  intervalMs: 5000 },
    { name: 'Bot-Tokyo',  intervalMs: 7000 },
    { name: 'Bot-NYC',    intervalMs: 6000 },
  ],
  botsEnabled: true,
  botsIncludeTxs: false,
};
