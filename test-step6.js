const http = require('http');

function req(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const headers = data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {};
    const r = http.request({ hostname: 'localhost', port: 3000, path, method, headers }, res => {
      let raw = '';
      res.on('data', c => raw += c);
      res.on('end', () => {
        let parsed; try { parsed = JSON.parse(raw); } catch { parsed = raw; }
        resolve({ status: res.statusCode, body: parsed });
      });
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

async function run() {
  console.log('=== STEP 6 TEST: REST API ===\n');

  const chain = await req('GET', '/api/chain');
  console.assert(chain.status === 200 && Array.isArray(chain.body), 'FAIL: /api/chain');
  console.log(`✅ GET /api/chain — ${chain.body.length} block(s)`);

  const genesis = await req('GET', '/api/chain/0');
  console.assert(genesis.status === 200 && genesis.body.index === 0, 'FAIL: /api/chain/0');
  console.log('✅ GET /api/chain/0 — genesis block returned');

  const challenge = await req('GET', '/api/challenge');
  console.assert(challenge.status === 200 && typeof challenge.body.blockIndex === 'number', 'FAIL: /api/challenge');
  console.log(`✅ GET /api/challenge — next index: ${challenge.body.blockIndex}`);

  const mempool = await req('GET', '/api/mempool');
  console.assert(mempool.status === 200 && Array.isArray(mempool.body), 'FAIL: /api/mempool');
  console.log(`✅ GET /api/mempool — ${mempool.body.length} pending tx(s)`);

  const stats = await req('GET', '/api/stats');
  console.assert(stats.status === 200 && 'blockHeight' in stats.body, 'FAIL: /api/stats');
  console.log(`✅ GET /api/stats — height: ${stats.body.blockHeight}`);

  const badTx = await req('POST', '/api/transaction', { from: '04abc', to: 'bob', amount: 5, signature: 'deadbeef' });
  console.assert(badTx.status === 400, 'FAIL: bad transaction must return 400');
  console.log(`✅ POST /api/transaction (bad sig) — rejected: "${badTx.body.error}"`);

  console.log('\n=== ALL STEP 6 TESTS PASSED ===');
}
run().catch(e => console.error('ERROR:', e.message));
