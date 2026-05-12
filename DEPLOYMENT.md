# ArcPay — Testnet Deployment Guide

This guide walks through deploying ArcPay's smart contracts to a testnet and configuring the frontend to interact with them.

## Prerequisites

- Node.js 18+ and pnpm installed
- MetaMask (or compatible EVM wallet) with testnet funds
- A deployer private key with testnet ETH/ARC for gas

---

## Step 1 — Get Testnet Funds

### Ethereum Sepolia (recommended for initial testing)
1. Add Sepolia to MetaMask: Settings → Networks → Add Network → Sepolia
2. Get test ETH from a faucet:
   - https://sepoliafaucet.com
   - https://faucet.quicknode.com/ethereum/sepolia
3. Get testnet USDC from Circle:
   - https://faucet.circle.com → select "Ethereum Sepolia"
   - USDC address: `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`

### Arc Network Testnet
1. Add Arc Testnet to MetaMask:
   - Network Name: Arc Network Testnet
   - RPC URL: https://rpc.testnet.arc.network  ← confirm with Arc team
   - Chain ID: 4565  ← confirm with Arc team
   - Currency: ARC
2. Get testnet ARC and USDC from the Arc faucet (link TBC from Arc team)

---

## Step 2 — Configure Deployer Key

```bash
cd contracts
cp .env.example .env
```

Edit `contracts/.env`:
```
PRIVATE_KEY=0xYOUR_DEPLOYER_PRIVATE_KEY
SEPOLIA_RPC_URL=https://rpc.ankr.com/eth_sepolia
# or for Arc:
ARC_TESTNET_RPC_URL=https://rpc.testnet.arc.network
```

> **Never commit `.env` to version control.**

---

## Step 3 — Compile Contracts

```bash
cd contracts
pnpm run compile
```

This generates ABI artifacts in `contracts/artifacts/`.

---

## Step 4 — Deploy Contracts

### To Sepolia:
```bash
cd contracts
pnpm run deploy:sepolia
```

### To Arc Network Testnet:
```bash
cd contracts
pnpm run deploy:arc
```

### To Local Hardhat Node (for development):
```bash
# Terminal 1 — start local node
cd contracts && pnpm run node

# Terminal 2 — deploy
cd contracts && pnpm run deploy:local
```

The deploy script outputs addresses and writes two files:
- `contracts/deployments/<network>.json` — full deployment record
- `contracts/deployments/<network>.env` — frontend env snippet

---

## Step 5 — Configure the Frontend

Copy the generated env file:
```bash
# For Sepolia:
cp contracts/deployments/sepolia.env artifacts/arcpay/.env.local

# For Arc:
cp contracts/deployments/arc.env artifacts/arcpay/.env.local

# For local:
cp contracts/deployments/localhost.env artifacts/arcpay/.env.local
```

The `.env.local` will look like:
```env
VITE_CHAIN_ID=11155111
VITE_INVOICE_REGISTRY_ADDRESS=0xABC...
VITE_PAYMENT_ESCROW_ADDRESS=0xDEF...
VITE_INVOICE_NFT_ADDRESS=0x123...
VITE_USDC_ADDRESS=0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238
VITE_EURC_ADDRESS=0x08210F9170F89Ab7658F0B5E3fF39b0E03C594D4
```

---

## Step 6 — Restart the Frontend

```bash
# The Replit workflow will auto-restart when .env.local changes.
# Or manually restart:
pnpm --filter @workspace/arcpay run dev
```

The payment page (`/pay/:id`) will now show "Live on-chain settlement" and
the "Connect Wallet to Pay" button will trigger real MetaMask transactions.

---

## Step 7 — Verify Contracts (Optional)

Verify source code on Etherscan for transparency:

```bash
cd contracts

# InvoiceRegistry
npx hardhat verify --network sepolia \
  <INVOICE_REGISTRY_ADDRESS> \
  <USDC_ADDRESS> \
  <EURC_ADDRESS>

# PaymentEscrow
npx hardhat verify --network sepolia \
  <PAYMENT_ESCROW_ADDRESS> \
  <INVOICE_REGISTRY_ADDRESS>

# InvoiceNFT
npx hardhat verify --network sepolia \
  <INVOICE_NFT_ADDRESS>
```

---

## Payment Flow (What Happens On-Chain)

When a user clicks "Pay" on `/pay/:id`:

1. **Approve** — MetaMask popup: `USDC.approve(PaymentEscrow, amount)`
   - Grants the escrow contract permission to spend the user's USDC
   
2. **Fund Escrow** — MetaMask popup: `PaymentEscrow.fundEscrow(invoiceId, payee, USDC, amount, 0)`
   - USDC moves from payer's wallet → escrow contract
   - `EscrowFunded` event emitted on-chain

3. **Release** — MetaMask popup: `PaymentEscrow.releaseEscrow(escrowId)`
   - Escrow pays USDC to the payee (invoice creator)
   - Calls `InvoiceRegistry.markPaid()` — invoice status updated on-chain
   - `EscrowReleased` + `InvoicePaid` events emitted

4. **DB Sync** — ArcPay API updates the off-chain invoice record with the tx hash

Total cost: ~3 × $0.01 = ~$0.03 on Arc Network (3 transactions at ~$0.01 each)

---

## Arc Network Specifics

- **Gas token**: USDC (not ETH) — users pay gas directly in stablecoins
- **Finality**: Sub-second — no waiting for confirmations
- **Privacy**: Set `privacyEnabled: true` when creating invoices to hide amounts
- **StableFX**: Cross-currency settlement (USDC → EURC) via Arc's built-in FX layer
- **Unified Balance**: Users can pay from Ethereum/Base/Arbitrum USDC without bridging manually

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| "Contracts not yet deployed" banner | Set `VITE_INVOICE_REGISTRY_ADDRESS` in `.env.local` |
| "Insufficient balance" | Get testnet USDC from Circle faucet |
| MetaMask shows wrong network | Click "Switch to Arc Network" in the wallet button |
| Transaction reverts | Check that USDC `approve()` was called before `fundEscrow()` |
| `transfer failed. Did you approve?` | The approve step may have failed — retry the payment |
