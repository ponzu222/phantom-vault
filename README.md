<div align="center">

# 👻 PhantomVault

**Autonomous private trading agent on Base**

[![Built on Base](https://img.shields.io/badge/Built%20on-Base-0052FF?style=flat-square&logo=coinbase&logoColor=white)](https://base.org)
[![ERC-8004](https://img.shields.io/badge/ERC--8004-Agent%20Identity-8B5CF6?style=flat-square)](https://eips.ethereum.org/EIPS/eip-8004)
[![x402](https://img.shields.io/badge/x402-Payments-06B6D4?style=flat-square)](https://x402.org)
[![Railgun](https://img.shields.io/badge/Railgun-ZK%20Privacy-10B981?style=flat-square)](https://railgun.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

*Zero trace. Full control. Nothing to copy.*

</div>

---

## The Problem

Every wallet on Base is public. The moment you make a profitable trade, copy-trade bots see it, replicate it, and front-run your next move. Your alpha has a shelf life of seconds.

## The Solution

PhantomVault breaks the pattern completely:

```
Your wallet ──► PhantomVault agent ──► [ephemeral wallet A] ──► Trade 1
                                   └──► [ephemeral wallet B] ──► Trade 2
                                   └──► [ephemeral wallet C] ──► Trade 3
                                                │
                                        All profits
                                                │
                                                ▼
                                     ┌──────────────────┐
                                     │  Railgun ZK Vault │
                                     │  (shielded pool)  │
                                     └──────────────────┘
                                                │
                                                ▼
                                          Your wallet
```

- **Each trade** uses a freshly generated ephemeral wallet, discarded after execution
- **Each profit** routes through Railgun ZK — source mathematically untraceable
- **Your main wallet** only ever touches the vault — never the trading wallets
- **No pattern** = nothing for bots to track or replicate

---

## How It Works

### 1. Deploy your agent

Connect your wallet → configure trade parameters → fund the vault → agent goes live. The agent registers itself on-chain with an ERC-8004 identity NFT.

### 2. Agent executes trades

```
generate_ephemeral_wallet()       # fresh EOA, key in memory only
    │
    ▼
vault.fund(ephemeral, amount)     # send ETH from vault to ephemeral
    │
    ▼
ephemeral.execute_swap(token)     # sign + broadcast trade
    │
    ▼
railgun.shield(profit)            # ZK-shield the profit
    │
    ▼
destroy_ephemeral()               # wipe key from memory
```

### 3. Collect profits

Withdraw from VaultCore anytime. ZK-proof the source. Move on.

---

## Architecture

```
phantom-vault/
│
├── contracts/                    ← On-chain state
│   ├── VaultCore.sol             Profit accumulator (onlyAgent deposit, onlyOwner withdraw)
│   ├── AgentRegistry.sol         ERC-8004 identity + reputation registry
│   └── scripts/deploy.ts         Hardhat deploy script
│
├── backend/                      ← Node.js agent runtime
│   └── src/
│       ├── stealth/wallet.ts     Ephemeral wallet engine (generate/destroy)
│       ├── vault/core.ts         VaultCore SDK layer (viem)
│       ├── signals/market.ts     x402-gated trade signal generator
│       ├── api/routes.ts         REST endpoints
│       ├── ws/index.ts           WebSocket server (live trade feed)
│       └── db/index.ts           SQLite persistence layer
│
├── frontend/                     ← React 18 + Vite dashboard
│   └── src/
│       ├── App.tsx               Main app with routing
│       ├── hooks/useWallet.ts    MetaMask / Coinbase Wallet hook
│       └── index.css             Tailwind base styles
│
└── docs/
    ├── architecture.md           Full system design
    ├── stealth-wallets.md        Ephemeral wallet deep dive
    └── x402-signals.md          Signal market API reference
```

---

## Stack

| Layer | Technology | Purpose |
|---|---|---|
| Agent Identity | **ERC-8004** | On-chain NFT identity + reputation |
| Payments | **x402 (USDC)** | Machine-native micropayments |
| Privacy | **Railgun ZK** | Shielded profit routing |
| Chain | **Base** | L2 settlement |
| Contracts | **Solidity 0.8.28** | VaultCore + AgentRegistry |
| Backend | **Node.js + Express** | Agent runtime |
| Frontend | **React 18 + Vite** | Dashboard |
| Database | **SQLite** | Local persistence |

---

## Quickstart

> Requirements: Node.js 18+, MetaMask or Coinbase Wallet, ETH on Base Sepolia

### Step 1 — Deploy contracts

```bash
git clone https://github.com/YOUR_USERNAME/phantom-vault
cd phantom-vault/contracts

npm install
cp .env.example .env
# Edit .env: add BASE_SEPOLIA_RPC_URL and WALLET_KEY

npx hardhat run scripts/deploy.ts --network base-sepolia
# Copy the output addresses to backend/.env
```

### Step 2 — Start the backend

```bash
cd ../backend
npm install
cp .env.example .env
# Edit .env: add contract addresses from step 1

npm run dev
# Running on http://localhost:3001
```

### Step 3 — Start the frontend

```bash
cd ../frontend
npm install
npm run dev
# Open http://localhost:5173
```

---

## Smart Contracts

### VaultCore.sol

Accumulates trading profits. Only the registered agent can deposit. Only the owner can withdraw.

```solidity
// Deposit profit from an ephemeral wallet (onlyAgent)
function deposit() external payable onlyAgent

// Withdraw to any address (onlyOwner)
function withdraw(address payable to, uint256 amount) external onlyOwner nonReentrant

// Update the authorized agent address
function setAgent(address _agent) external onlyOwner

// Current vault balance
function getBalance() external view returns (uint256)
```

### AgentRegistry.sol

ERC-8004 compatible identity registry. Each agent mints an NFT on registration.

```solidity
// Register agent, mint identity NFT, returns agentId
function register(string calldata metadataURI) external returns (uint256 agentId)

// Retrieve full agent info
function getAgent(uint256 agentId) external view returns (AgentInfo memory)

// Update reputation score 0–100 (validators only)
function updateReputation(uint256 agentId, uint8 score) external onlyValidator
```

---

## x402 Signal Market

Trade signals gated by x402. Pay per request in USDC on Base — no API key, no subscription.

```bash
# Without payment — returns 402
curl https://api.phantom-vault.xyz/api/signals

# With x402 receipt header — returns signal
curl https://api.phantom-vault.xyz/api/signals \
  -H "X-402-Receipt: <signed_receipt>"
```

Response:

```json
{
  "id": "k7x2m9",
  "pair": "BRETT/ETH",
  "direction": "buy",
  "conviction": 87,
  "priceUsdc": 0.01,
  "createdAt": 1735000000
}
```

---

## Environment Variables

**`contracts/.env`**
```env
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
WALLET_KEY=0x...
BASESCAN_API_KEY=...
```

**`backend/.env`**
```env
PORT=3001
BASE_RPC_URL=https://sepolia.base.org
VAULT_CONTRACT=0x...
AGENT_REGISTRY=0x...
FRONTEND_URL=http://localhost:5173

X402_RECEIVER=0x...
X402_NETWORK=base-sepolia
X402_PRICE_USD=0.01
X402_FACILITATOR_URL=https://facilitator.x402.org

RAILGUN_RPC=https://rpc.railgun.org
```

---

## Roadmap

- [x] VaultCore smart contract (Solidity 0.8.28)
- [x] AgentRegistry — ERC-8004 compatible
- [x] Ephemeral wallet engine (in-memory, never persisted)
- [x] x402 signal market (pay-per-signal in USDC)
- [x] React dashboard with deploy wizard
- [x] WebSocket live trade feed
- [ ] Railgun mainnet integration
- [ ] ZK proof of trade execution
- [ ] Multi-agent fleet coordination
- [ ] Telegram bot interface
- [ ] DAO governance for vault parameters

---

## Security

| Concern | Mitigation |
|---|---|
| Key exposure | Ephemeral keys are in-memory only — never written to disk, DB, or logs |
| Reentrancy | VaultCore uses OpenZeppelin `ReentrancyGuard` |
| Unauthorized withdrawal | `onlyOwner` modifier + no fallback deposit from external wallets |
| Fake x402 receipts | Receipts cryptographically verified against on-chain facilitator |
| Oracle manipulation | Agent registry uses trusted validator whitelist |

> ⚠️ **Experimental software.** Contracts have not been externally audited. Use Base Sepolia before deploying to mainnet.

---

## Contributing

1. Fork the repo
2. Create a branch: `git checkout -b feat/your-feature`
3. Commit: `git commit -m "feat: your feature"`
4. Push and open a PR

---

## License

[MIT](LICENSE) — use freely, build boldly.

---

## Related Projects & Ecosystem

| Project | Description |
|---|---|
| [ERC-8004](https://eips.ethereum.org/EIPS/eip-8004) | Trustless agent identity standard |
| [awesome-erc8004](https://github.com/sudeepb02/awesome-erc8004) | Curated ERC-8004 resources |
| [x402](https://x402.org) | Machine-native HTTP payment protocol |
| [awesome-x402](https://github.com/Merit-Systems/awesome-x402) | Curated x402 resources |
| [Railgun Community](https://github.com/Railgun-Community) | ZK privacy for DeFi |
| [Base Docs](https://docs.base.org) | Base developer documentation |

---

<div align="center">

Built for the agent economy. 👻

</div>
