# MineRace — Blockchain from Scratch

A balance-model blockchain built in pure JavaScript. Multiple miners — a browser UI, server-side bots, and a custom bot — compete to mine blocks using Proof of Work. First valid block wins. Everything runs in Docker, with a local Ollama LLM that answers questions about the chain state.

Core difference from Bitcoin: MineRace uses the **balance / account model** (like Ethereum), not UTXO. Each address maps to a single balance number.

## Stack
- Node.js + Express (blockchain engine + REST API)
- elliptic (ECDSA secp256k1 — the same curve as Bitcoin)
- Node.js built-in `crypto` (SHA-256)
- Pure HTML/CSS/JS frontend with an SVG chain explorer
- Web Worker for browser-side mining (no UI freeze)
- Ollama (local LLM, free, no API key)
- Docker + docker-compose

## Quick Start (Docker)
```bash
docker compose up --build
# In a new terminal, pull the AI model once (~2GB):
docker exec minerace-ollama-1 ollama pull llama3.2
# Open: http://localhost:3000
```

## Run Without Docker
```bash
npm install
node server.js          # http://localhost:3000 — bots start mining automatically
node my-bot.js           # (separate terminal) the custom bot that includes mempool txs
```

## Architecture
```
Browser UI ─────────────────────────────┐
Custom Bot (my-bot.js) ──────────────────┤
                                         v
                              Node.js Express App
                              |-- Blockchain Engine
                              |     |-- Block.js
                              |     |-- Blockchain.js
                              |     |-- Transaction.js
                              |     +-- Wallet.js
                              |-- REST API (routes/)
                              |-- Bot Miners (bots/)
                              +-- data/blocks/ (one JSON file per block)
                                         |
                              Ollama (local LLM)
```

## REST API
| Endpoint | Method | Description |
|---|---|---|
| `/api/chain` | GET | Full blockchain |
| `/api/chain/:index` | GET | Single block |
| `/api/balance/:address` | GET | Confirmed + available balance |
| `/api/mempool` | GET | Pending transactions |
| `/api/challenge` | GET | previousHash, difficulty, pendingTxs, blockIndex |
| `/api/transaction` | POST | Submit a signed transaction |
| `/api/submitBlock` | POST | Submit a mined block (first valid wins, 409 if stale) |
| `/api/chat` | POST | Ask the AI about chain state |
| `/api/stats` | GET | Mining leaderboard, chain height, validity |

## `submitBlock` validation rules
1. `previousHash` matches the current chain tip
2. Hash starts with the required number of zeros (difficulty)
3. Exactly one `MINING_REWARD` transaction, amount = 50
4. All other transactions have valid signatures and sufficient balance
5. Block index is not already mined (409 otherwise)

## Module Alignment
| Module | Concept | Applied in |
|---|---|---|
| M2 | SHA-256, ECDSA | Block hashing, wallet keys, transaction signing |
| M3 | Building a cryptocurrency | Full engine: balances, mempool, rewards |
| M4 | Proof of Work + mining | Mining competition, bot miners |
| M5 | Network, forks | Stale-block handling (HTTP 409) |
| M6 | Balance model (Ethereum) | Account balances instead of UTXO |

## Tests
```bash
node test-step1.js   # Block + chain + disk persistence
node test-step2.js   # Proof of Work
node test-step3.js   # Wallet + ECDSA
node test-step4.js   # Transactions + balances
node test-step5.js   # Mining rewards
# steps 6-10 need the server running (node server.js &):
node test-step6.js   # REST API
node test-step7.js   # Bot miners (waits 15s)
node test-step8.js   # Frontend served
node test-step9.js   # AI agent
node test-step10.js  # Docker
```

---

&copy; 2026 G.M.I
