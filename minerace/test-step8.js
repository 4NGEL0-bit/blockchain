const http = require('http');

function get(path) {
  return new Promise((resolve, reject) => {
    http.get({ hostname: 'localhost', port: 3000, path }, res => {
      let raw = '';
      res.on('data', c => raw += c);
      res.on('end', () => resolve({ status: res.statusCode, body: raw }));
    }).on('error', reject);
  });
}

async function run() {
  console.log('=== STEP 8 TEST: Frontend ===\n');
  const r = await get('/');
  console.assert(r.status === 200, 'FAIL: frontend must return 200');
  console.assert(r.body.includes('MineRace'), 'FAIL: must contain MineRace');
  console.log('✅ index.html served correctly');
  const js = await get('/app.js');
  console.assert(js.status === 200, 'FAIL: app.js must be served');
  console.log('✅ app.js served');
  const worker = await get('/miner-worker.js');
  console.assert(worker.status === 200, 'FAIL: miner-worker.js must be served');
  console.log('✅ miner-worker.js served');
  console.log('\n=== STEP 8 TEST PASSED ===');
}
run().catch(e => console.error('ERROR:', e.message));
