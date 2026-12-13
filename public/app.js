// ─── Elliptic (loaded from CDN) ───────────────────────────
const EC = elliptic.ec;
const ec = new EC('secp256k1');

// ─── State ────────────────────────────────────────────────
let wallets  = JSON.parse(localStorage.getItem('wallets') || '[]');
let activeWallet = null;
let miningWorker = null;
let chain = [];

// ─── Helpers ──────────────────────────────────────────────
function sha256hex(str) {
  const buf = new TextEncoder().encode(str);
  return crypto.subtle.digest('SHA-256', buf).then(b =>
    Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2,'0')).join('')
  );
}

function shortAddr(addr) {
  if (!addr || addr === 'MINING_REWARD') return addr;
  return addr.slice(0,10) + '...' + addr.slice(-6);
}

function saveWallets() {
  localStorage.setItem('wallets', JSON.stringify(wallets));
}

// ─── Wallet UI ────────────────────────────────────────────
document.getElementById('btn-new-wallet').onclick = () => {
  const kp = ec.genKeyPair();
  const w = { pub: kp.getPublic('hex'), priv: kp.getPrivate('hex') };
  wallets.push(w);
  saveWallets();
  renderWallets();
  selectWallet(wallets.length - 1);
};

function renderWallets() {
  const list = document.getElementById('wallet-list');
  list.innerHTML = '';
  wallets.forEach((w, i) => {
    const btn = document.createElement('button');
    btn.className = 'wallet-btn' + (activeWallet === i ? ' active' : '');
    btn.textContent = shortAddr(w.pub);
    btn.onclick = () => selectWallet(i);
    list.appendChild(btn);
  });
}

function selectWallet(i) {
  activeWallet = i;
  renderWallets();
  refreshWalletInfo();
  document.getElementById('wallet-info').style.display = 'block';
}

function refreshWalletInfo() {
  if (activeWallet === null) return;
  const w = wallets[activeWallet];
  document.getElementById('wallet-address').textContent = w.pub;
  fetch(`/api/balance/${w.pub}`)
    .then(r => r.json())
    .then(d => {
      document.getElementById('wallet-balance').textContent   = d.confirmed;
      document.getElementById('wallet-available').textContent = d.available;
    });
}

// ─── Send Transaction ─────────────────────────────────────
document.getElementById('btn-send-tx').onclick = async () => {
  if (activeWallet === null) return alert('Select a wallet first');
  const w      = wallets[activeWallet];
  const to     = document.getElementById('tx-to').value.trim();
  const amount = parseInt(document.getElementById('tx-amount').value);
  const result = document.getElementById('tx-result');

  if (!to || !amount) return result.innerHTML = '<span class="err">Fill all fields</span>';

  const h   = await sha256hex(`${w.pub}${to}${amount}`);
  const kp  = ec.keyFromPrivate(w.priv, 'hex');
  const sig = kp.sign(h).toDER('hex');

  const res = await fetch('/api/transaction', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: w.pub, to, amount, signature: sig }),
  });
  const data = await res.json();

  if (res.ok) {
    result.innerHTML = '<span class="ok">✅ Transaction sent</span>';
  } else {
    result.innerHTML = `<span class="err">❌ ${data.error}</span>`;
  }
  refreshWalletInfo();
};

// ─── Mining ───────────────────────────────────────────────
document.getElementById('btn-mine').onclick = startMining;
document.getElementById('btn-stop-mine').onclick = stopMining;

async function startMining() {
  if (activeWallet === null) return alert('Select a wallet first');
  if (miningWorker) return;

  const w   = wallets[activeWallet];
  const ch  = await fetch('/api/challenge').then(r => r.json());
  const txs = [
    ...ch.pendingTxs,
    { from: 'MINING_REWARD', to: w.pub, amount: 50, signature: null },
  ];

  document.getElementById('mine-status').textContent = 'Mining...';
  document.getElementById('btn-mine').disabled      = true;
  document.getElementById('btn-stop-mine').disabled = false;

  miningWorker = new Worker('miner-worker.js');
  miningWorker.postMessage({
    index: ch.blockIndex, timestamp: Date.now(),
    previousHash: ch.previousHash,
    transactions: txs, difficulty: ch.difficulty,
  });

  miningWorker.onmessage = async (e) => {
    if (e.data.type === 'progress') {
      document.getElementById('mine-nonce').textContent = `Nonce: ${e.data.nonce.toLocaleString()}`;
    }
    if (e.data.type === 'found') {
      stopMining();
      const block = {
        index: ch.blockIndex, timestamp: Date.now(),
        previousHash: ch.previousHash,
        transactions: txs, nonce: e.data.nonce, hash: e.data.hash,
      };
      const res  = await fetch('/api/submitBlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(block),
      });
      const data = await res.json();
      const el   = document.getElementById('mine-result');
      if (res.ok) {
        el.innerHTML = `<span class="ok">✅ ${data.message}</span>`;
      } else {
        el.innerHTML = `<span class="err">❌ ${data.error}</span>`;
      }
      refreshWalletInfo();
    }
  };
}

function stopMining() {
  if (miningWorker) { miningWorker.terminate(); miningWorker = null; }
  document.getElementById('mine-status').textContent   = 'Idle';
  document.getElementById('btn-mine').disabled         = false;
  document.getElementById('btn-stop-mine').disabled    = true;
  document.getElementById('mine-nonce').textContent    = 'Nonce: —';
}

// ─── Chain SVG Explorer ───────────────────────────────────
function renderChain(blocks) {
  const svg    = document.getElementById('chain-svg');
  const W      = 120, H = 70, GAP = 40, PAD = 20;
  const total  = blocks.length;
  const svgW   = Math.max(600, total * (W + GAP) + PAD * 2);
  svg.setAttribute('viewBox', `0 0 ${svgW} 160`);
  svg.setAttribute('width', svgW);
  svg.innerHTML = '';

  const colors = ['#f7931a','#22d3ee','#8b5cf6','#34d399','#f87171','#fbbf24'];
  const minerColor = {};
  let colorIdx = 0;

  function getColor(miner) {
    if (!minerColor[miner]) minerColor[miner] = colors[colorIdx++ % colors.length];
    return minerColor[miner];
  }

  blocks.forEach((b, i) => {
    const x    = PAD + i * (W + GAP);
    const y    = 45;
    const reward = b.transactions.find(t => t.from === 'MINING_REWARD');
    const miner  = reward ? reward.to : 'genesis';
    const color  = getColor(miner);
    const valid  = b.hash && b.hash.startsWith('0'.repeat(3));

    // Connector arrow
    if (i > 0) {
      const line = document.createElementNS('http://www.w3.org/2000/svg','line');
      line.setAttribute('x1', PAD + (i-1)*(W+GAP) + W);
      line.setAttribute('y1', y + H/2);
      line.setAttribute('x2', x);
      line.setAttribute('y2', y + H/2);
      line.setAttribute('stroke', '#30363d');
      line.setAttribute('stroke-width', '2');
      svg.appendChild(line);
    }

    // Block rect
    const rect = document.createElementNS('http://www.w3.org/2000/svg','rect');
    rect.setAttribute('x', x); rect.setAttribute('y', y);
    rect.setAttribute('width', W); rect.setAttribute('height', H);
    rect.setAttribute('rx', '8');
    rect.setAttribute('fill', '#161b22');
    rect.setAttribute('stroke', valid ? color : '#f85149');
    rect.setAttribute('stroke-width', '2');
    rect.style.cursor = 'pointer';
    rect.onclick = () => showBlockDetail(b, color);
    svg.appendChild(rect);

    // Index label
    const idx = document.createElementNS('http://www.w3.org/2000/svg','text');
    idx.setAttribute('x', x + W/2); idx.setAttribute('y', y + 20);
    idx.setAttribute('text-anchor','middle');
    idx.setAttribute('fill', color);
    idx.setAttribute('font-size','13');
    idx.setAttribute('font-weight','bold');
    idx.textContent = `#${b.index}`;
    svg.appendChild(idx);

    // Miner label
    const ml = document.createElementNS('http://www.w3.org/2000/svg','text');
    ml.setAttribute('x', x + W/2); ml.setAttribute('y', y + 38);
    ml.setAttribute('text-anchor','middle');
    ml.setAttribute('fill','#8b949e');
    ml.setAttribute('font-size','9');
    ml.textContent = shortAddr(miner);
    svg.appendChild(ml);

    // Tx count
    const txc = document.createElementNS('http://www.w3.org/2000/svg','text');
    txc.setAttribute('x', x + W/2); txc.setAttribute('y', y + 55);
    txc.setAttribute('text-anchor','middle');
    txc.setAttribute('fill','#8b949e');
    txc.setAttribute('font-size','9');
    const userTxs = b.transactions.filter(t => t.from !== 'MINING_REWARD').length;
    txc.textContent = `${userTxs} tx(s)`;
    svg.appendChild(txc);

    // Hash label
    const hl = document.createElementNS('http://www.w3.org/2000/svg','text');
    hl.setAttribute('x', x + W/2); hl.setAttribute('y', y + H - 6);
    hl.setAttribute('text-anchor','middle');
    hl.setAttribute('fill','#30363d');
    hl.setAttribute('font-size','8');
    hl.textContent = b.hash ? b.hash.slice(0,12)+'...' : '';
    svg.appendChild(hl);
  });
}

function showBlockDetail(b, color) {
  const reward = b.transactions.find(t => t.from === 'MINING_REWARD');
  document.getElementById('detail-index').textContent = b.index;
  document.getElementById('detail-hash').textContent  = b.hash;
  document.getElementById('detail-miner').textContent = reward ? reward.to : 'N/A';
  document.getElementById('detail-nonce').textContent = b.nonce;
  document.getElementById('detail-txs').textContent   =
    `${b.transactions.filter(t=>t.from!=='MINING_REWARD').length} user tx(s)`;
  document.getElementById('block-detail').style.display = 'block';
}

// ─── Leaderboard ──────────────────────────────────────────
function renderLeaderboard(miners) {
  const tbody = document.getElementById('leaderboard-body');
  tbody.innerHTML = '';
  miners.sort((a,b) => b.blocksMined - a.blocksMined).forEach(m => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="mono">${shortAddr(m.address)}</td>
      <td>${m.blocksMined}</td>
      <td>${m.earnings} coins</td>`;
    tbody.appendChild(tr);
  });
}

// ─── Mempool ──────────────────────────────────────────────
function renderMempool(txs) {
  const el = document.getElementById('mempool-list');
  if (!txs.length) { el.textContent = 'No pending transactions'; return; }
  el.innerHTML = txs.map(tx =>
    `<div class="mempool-tx">
      <span class="mono">${shortAddr(tx.from)}</span> →
      <span class="mono">${shortAddr(tx.to)}</span>:
      <b>${tx.amount}</b> coins
    </div>`
  ).join('');
}

// ─── AI Chat ──────────────────────────────────────────────
document.getElementById('btn-chat').onclick = sendChat;
document.getElementById('chat-input').onkeydown = e => { if(e.key==='Enter') sendChat(); };

async function sendChat() {
  const input = document.getElementById('chat-input');
  const log   = document.getElementById('chat-log');
  const msg   = input.value.trim();
  if (!msg) return;
  input.value = '';

  log.innerHTML += `<div class="chat-msg user">You: ${msg}</div>`;
  log.scrollTop = log.scrollHeight;

  const res  = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: msg }),
  });
  const data = await res.json();
  log.innerHTML += `<div class="chat-msg ai">AI: ${data.reply || data.error}</div>`;
  log.scrollTop = log.scrollHeight;
}

// ─── Polling Loop ─────────────────────────────────────────
async function poll() {
  try {
    const [chainData, stats, mempool] = await Promise.all([
      fetch('/api/chain').then(r=>r.json()),
      fetch('/api/stats').then(r=>r.json()),
      fetch('/api/mempool').then(r=>r.json()),
    ]);

    chain = chainData;
    renderChain(chain);
    renderLeaderboard(stats.miners);
    renderMempool(mempool);
    refreshWalletInfo();

    const statusEl = document.getElementById('status-text');
    statusEl.textContent = `Height: ${stats.blockHeight} | Valid: ${stats.chainValid ? '✅' : '❌'}`;
    statusEl.style.color = stats.chainValid ? '#3fb950' : '#f85149';
  } catch(e) {
    console.error('Poll error:', e);
  }
}

// Init
renderWallets();
if (wallets.length > 0) selectWallet(0);
poll();
setInterval(poll, 3000);
