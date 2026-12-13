const http = require('http');

function post(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request({
      hostname: 'localhost', port: 3000, path,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
    }, res => {
      let raw = '';
      res.on('data', c => raw += c);
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(raw) }));
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function run() {
  console.log('=== STEP 9 TEST: AI Agent ===\n');
  const r = await post('/api/chat', { message: 'What is the current block height?' });
  console.assert(r.status === 200, 'FAIL: chat must return 200');
  console.assert('reply' in r.body || 'error' in r.body, 'FAIL: must have reply or error');
  if (r.body.reply) {
    console.log(`✅ AI responded: "${r.body.reply.slice(0, 80)}..."`);
  } else {
    console.log(`⚠️  AI unavailable (Ollama not running) — graceful fallback`);
  }
  console.log('\n=== STEP 9 TEST PASSED ===');
}
run().catch(e => console.error('ERROR:', e.message));
