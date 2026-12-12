# LOST SLOT — Ancient Temple Web3 Slot Game

A full-stack Web3 Slot Machine built with **Solidity (`^0.8.24`)**, **Hardhat**, **OpenZeppelin v5**, **ReactJS (Vite)**, and **web3.js v4**.

Features an atmospheric ancient-ruins **"Lost Slot"** 5×3 cabinet with custom SVG relic artwork, procedural Web Audio temple sound effects, animated SVG paylines, **MetaMask On-Chain Mode**, and an instant **Demo Play Mode** mirroring the Solidity payout engine 1:1.

---

## Features

### Smart Contract (`contracts/contracts/LostSlot.sol`)
- **5×3 Reels & 9 Paylines**: Horizontal, diagonal V, Pyramid Peak, Temple Steps, Golden Arch, and Sunken Basin lines.
- **8 Weighted Ancient Relic Symbols**: Stone Rune, Sun Coin, Temple Sapphire, Ruby Chalice, Golden Compass, Emerald Scarab, **Golden Idol (`WILD`)**, and **Lost Temple (`SCATTER`)**.
- **Optimal Wild Substitution**: Automatically selects the higher of pure-Wild or substituted-regular symbol payout on every payline.
- **Scatter Free Spins**: 3, 4, or 5 Scatters anywhere on the 15-cell grid award instant payouts plus **5, 10, or 15 on-chain Free Spins** (`spinFree()`) with a **2× line win multiplier** and locked wager size.
- **Progressive Temple Jackpot**: 5% of every paid spin feeds `jackpotPool`. Landing **5× WILD on Payline 1 (Center Row)** wins the entire progressive pool on top of the 50× line win.
- **Security & Solvency**:
  - OpenZeppelin `Ownable`, `Pausable`, and `ReentrancyGuard`.
  - Bankroll solvency guard (`houseLiquidity() >= 50 * bet`) separating `jackpotPool` and deferred payouts from withdrawable house profits.
  - Pull-payment fallback (`pendingWithdrawals` + `claimPendingWinnings()`) if a player contract rejects direct ETH transfers.
  - Virtual `_nextSeed()` hook ready for Chainlink VRF v2.5 integration on mainnet.

### Frontend (`frontend/`)
- **ReactJS 18 + Vite + web3.js v4**: Full MetaMask connection, automatic network/account syncing, on-chain `SpinResult` event decoding, 1-click Hardhat Local network switcher, and custom contract address override.
- **Instant Demo Play Mode**: Playable immediately without a wallet or local node (replicates Solidity weights, paylines, Free Spins, and Jackpot).
- **Rich Temple UI**: Animated particle canvas, flickering stone pillars & torches, staggered mechanical reel landings, glowing SVG payline visualizer, Turbo/Auto-Spin, Spacebar spin shortcut, Paytable modal, and Spin Ledger drawer.

---

## Project Structure

```text
slot-game-smart-contract/
├── contracts/                  # Hardhat Solidity project
│   ├── contracts/
│   │   ├── LostSlot.sol        # Main Web3 slot smart contract
│   │   └── test/               # Deterministic test harness & pull-payment helper
│   ├── scripts/deploy.js       # Deploys LostSlot + exports ABI/address to frontend
│   └── test/LostSlot.test.js   # 15 unit tests covering all game & security paths
├── frontend/                   # ReactJS + web3.js v4 app
│   └── src/
│       ├── components/         # TempleBackdrop, SlotSymbols, SlotMachine, ControlDeck, Modals
│       ├── constants/          # Paytable, paylines, weights (1:1 with LostSlot.sol)
│       ├── contracts/          # Auto-generated LostSlot.json (ABI + addresses)
│       └── utils/              # web3Client.js, demoEngine.js, soundEngine.js
├── netlify.toml                # Netlify SPA build configuration
└── package.json                # Root workspace convenience scripts
```

---

## Quick Start

### 1. Install dependencies
```bash
npm run install:all
```

### 2. Run Smart Contract Tests
```bash
npm run test:contracts
```

### 3. Local Blockchain + Deploy + Play On-Chain
In terminal 1, start the local Hardhat EVM node:
```bash
npm run node
```

In terminal 2, deploy `LostSlot` (funds 10 ETH treasury + 0.5 ETH progressive jackpot and updates `frontend/src/contracts/LostSlot.json`):
```bash
npm run deploy:local
```

In terminal 3, start the React frontend:
```bash
npm run dev
```

Open `http://localhost:5173`, connect MetaMask (use **Settings → Switch MetaMask to Hardhat (31337)** and import one of Hardhat's test private keys), or switch to **Demo Play** to spin immediately!

### 4. Sepolia Testnet Deployment
Copy `contracts/.env.example` to `contracts/.env`, set `SEPOLIA_RPC_URL` and `PRIVATE_KEY`, then run:
```bash
npm --prefix contracts run deploy:sepolia
```

---

## Security Note on On-Chain Randomness
`LostSlot.sol` uses `block.prevrandao` + nonce entropy for instant single-transaction local/testnet play. Before deploying with real mainnet value, override `_nextSeed()` / `_executeSpin()` with a verifiable commit-reveal callback using **Chainlink VRF v2.5**.
