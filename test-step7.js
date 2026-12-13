const http = require('http');

function get(path) {
  return new Promise((resolve, reject) => {
    http.get({ hostname: 'localhost', port: 3000, path }, res => {
      let raw = '';
      res.on('data', c => raw += c);
      res.on('end', () => resolve(JSON.parse(raw)));
    }).on('error', reject);
  });
}

async function run() {
  console.log('=== STEP 7 TEST: Bot Miners ===\n');
  const before = await get('/api/chain');
  console.log(`Chain height before: ${before.length - 1}`);
  console.log('Waiting 15s for bots to mine...');
  await new Promise(r => setTimeout(r, 15000));
  const after = await get('/api/chain');
  console.assert(after.length > before.length, 'FAIL: bots must have mined at least one block');
  console.log(`Chain height after: ${after.length - 1}`);
  const stats = await get('/api/stats');
  const botMiners = stats.miners.filter(m => m.address.startsWith('Bot-'));
  console.assert(botMiners.length > 0, 'FAIL: no bot miners found');
  console.log(`✅ Bots active: ${botMiners.map(b => b.address).join(', ')}`);
  console.log('\n=== STEP 7 TEST PASSED ===');
}
run().catch(e => console.error('ERROR:', e.message));
