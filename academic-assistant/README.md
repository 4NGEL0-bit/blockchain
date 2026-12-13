# Decentralised Academic Assistant

A blockchain-based academic communication platform. A professor publishes announcements and documents whose integrity is provable on-chain; students acknowledge them with non-repudiable signed transactions; and a RAG-powered AI agent answers questions from group-filtered, on-chain-anchored context.

Four Solidity smart contracts (OpenZeppelin v5 `AccessControl`), a Node.js/Express backend, an in-memory TF-IDF retriever, and a MetaMask DApp frontend. Deployed and verified on the Ethereum Sepolia testnet.

**Live overview:** https://4ngel0-bit.github.io/academic-assistant/

## Architecture

```
Frontend (MetaMask DApp)  <->  Node.js API  <->  { Ethereum (Hardhat / Sepolia),  RAG AI }
```

| Layer | Stack | Role |
|-------|-------|------|
| Frontend | HTML/CSS/JS, ethers.js v6, MetaMask | Wallet = identity, no login; student chat + professor dashboard |
| Backend | Node.js, Express | 8 REST endpoints; SHA-256 hashing; group access control; RAG indexing |
| AI | TF-IDF cosine retrieval, NVIDIA Kimi K2.6 | Group-filtered retrieval-augmented generation |
| Blockchain | Solidity 0.8.20, OpenZeppelin v5, Hardhat | Immutable, verifiable, non-repudiable records |

## Smart contracts

| Contract | Responsibility |
|----------|----------------|
| `RoleManager.sol` | On-chain roles (admin / professor / student) and group membership |
| `AnnouncementLog.sol` | Professor-only announcements with SHA-256 content hash + integrity verification |
| `DocumentRegistry.sol` | On-chain document-hash registry; anyone can verify a file is untampered |
| `AcknowledgmentLog.sol` | Student acknowledgments — timestamped, non-repudiable, double-ack prevented |

## API

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Backend + blockchain connectivity |
| `/api/announcements` | POST | Publish announcement -> SHA-256 on-chain + RAG index |
| `/api/announcements` | GET | List announcements filtered by the caller's group |
| `/api/announcements/verify/:id` | GET | Verify announcement integrity against the on-chain hash |
| `/api/acknowledge/:id` | POST | Sign an acknowledgment on-chain |
| `/api/documents` | POST | Upload document -> SHA-256 hash registered on-chain |
| `/api/documents/verify/:id` | GET | Verify a document hash against the blockchain record |
| `/api/chat` | POST | Question -> RAG retrieval -> LLM generation -> answer |

## Tests

```
npx hardhat test
```

19 passing — role-based access, publish/verify, acknowledgment, and edge cases (wrong role, tampered hash, double-ack, cross-group isolation).

## Run locally

```bash
npm install
cp .env.example .env            # add your own LLM_API_KEY
npx hardhat compile
npx hardhat test                # 19 passing
npx hardhat node                # terminal 1 — local chain on :8545
npx hardhat run scripts/deploy.cjs --network localhost   # terminal 2
node backend/server.cjs         # serves the DApp on http://localhost:3001
```

The DApp frontend is served from `public/index.html`. MetaMask provides identity — no password system.

## Deployment

- **Sepolia testnet:** `0xc05570f0a717abeaf1c282583e222b4fec3fe46a` (block #10903553)
- **Local (Hardhat):** addresses recorded in `deployed.json`

## Stack

Solidity 0.8.20 · OpenZeppelin v5 · Hardhat 2.22 · Node.js · Express · ethers.js v6 · MetaMask · TF-IDF RAG · NVIDIA Kimi K2.6

---

&copy; 2026 G.M.I
