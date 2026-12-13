const { createHash } = globalThis.crypto ? globalThis : require('crypto');

function sha256(data) {
  const encoder = new TextEncoder();
  return crypto.subtle.digest('SHA-256', encoder.encode(data))
    .then(buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join(''));
}

self.onmessage = async function(e) {
  const { index, timestamp, previousHash, transactions, difficulty } = e.data;
  const target = '0'.repeat(difficulty);
  let nonce = 0;

  while (true) {
    const data = JSON.stringify({ index, timestamp, previousHash, transactions, nonce });
    const hash = await sha256(data);

    if (nonce % 500 === 0) {
      self.postMessage({ type: 'progress', nonce });
    }

    if (hash.startsWith(target)) {
      self.postMessage({ type: 'found', nonce, hash });
      return;
    }
    nonce++;
  }
};
