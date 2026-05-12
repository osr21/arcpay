# ArcPay — Deployment Guide

Complete step-by-step guide for deploying ArcPay smart contracts and frontend to Arc Network (Testnet and Mainnet).

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Arc Network Testnet (current)](#arc-network-testnet)
3. [Arc Network Mainnet](#arc-network-mainnet)
4. [Frontend Configuration](#frontend-configuration)
5. [Contract Verification](#contract-verification)
6. [Post-Deployment Checklist](#post-deployment-checklist)
7. [Protocol Fee Management](#protocol-fee-management)

---

## Prerequisites

- Node.js 24+ and pnpm installed
- MetaMask (or compatible EVM wallet)
- `DEPLOYER_PRIVATE_KEY` set in Replit Secrets — the deployer wallet pays gas and receives protocol fees by default
- Arc Testnet funds: get USDC from [faucet.circle.com](https://faucet.circle.com) (select Arc Testnet, 20 USDC / 2 hrs)

---

## Arc Network Testnet

### Network Details

| Property | Value |
|---|---|
| Chain ID | 5042002 (0x4cef52) |
| RPC | https://rpc.testnet.arc.network |
| Explorer | https://testnet.arcscan.app |
| USDC | `0x3600000000000000000000000000000000000000` (native system contract) |
| EURC | `0x89B50855Aa3bE2F677cD6303Cec089B5F319D72a` |

### Currently Deployed (May 2026)

| Contract | Address | Verified |
|---|---|---|
| InvoiceRegistry | `0x64D160b7E91e78e52dFc0e8829640E32A919164C` | ✅ |
| PaymentEscrow v3 | `0xAc6F84B255910D95efC4E90D6f1dd5A3e7FCe7e2` | ✅ |
| InvoiceNFT | `0x6F80056564491425273A6a481EcC5DAea9D57f23` | ✅ |

These are already live. No re-deployment needed unless you change the contracts.

### Re-deploy to Testnet (if needed)

```bash
# 1. Compile
cd contracts && pnpm run compile

# 2. Deploy
pnpm run deploy:arc

# 3. Copy env to frontend
cp contracts/deployments/arc.env artifacts/arcpay/.env.local

# 4. Restart the Vite dev server (required after .env.local changes)
```

---

## Arc Network Mainnet

### ⚠️ Pre-flight Checklist

Before running `deploy:arcmainnet`, all of these must be confirmed:

- [ ] **Arc Mainnet is live** — confirm at https://arc.network and https://arcscan.app
- [ ] **Chain ID 4564 confirmed** — verify with Arc team that mainnet chain ID is 4564 (0x11D4)
- [ ] **Mainnet USDC address** — get from Circle/Arc team; set as `ARC_MAINNET_USDC_ADDRESS` in `contracts/.env`
- [ ] **Mainnet EURC address** — get from Circle/Arc team; set as `ARC_MAINNET_EURC_ADDRESS` in `contracts/.env`
- [ ] **Deployer wallet funded** — wallet needs mainnet ARC for gas fees
- [ ] **Security review completed** — contracts are unaudited; review before deploying with real user funds
- [ ] **Treasury wallet decided** — `feeTo` defaults to deployer; update via `setFee()` post-deploy to use a multisig
- [ ] **Fee rate confirmed** — currently 30 bps (0.30%); max hard-cap is 500 bps (5%)

### Network Details

| Property | Value |
|---|---|
| Chain ID | 4564 (0x11D4) — **confirm with Arc team** |
| RPC | https://rpc.arc.network |
| Explorer | https://arcscan.app |
| USDC | TBC — confirm with Circle/Arc team |
| EURC | TBC — confirm with Circle/Arc team |

### Step 1 — Set Environment Variables

In `contracts/.env`:

```bash
# Required — from Replit Secrets (already set)
DEPLOYER_PRIVATE_KEY=0x...

# Required — confirm addresses with Arc/Circle team before filling these in
ARC_MAINNET_USDC_ADDRESS=0x...
ARC_MAINNET_EURC_ADDRESS=0x...

# Optional — defaults to https://rpc.arc.network
# ARC_MAINNET_RPC_URL=https://rpc.arc.network
```

> The deploy script will throw a clear error if either address is missing — this is intentional to prevent deploying with wrong token addresses.

### Step 2 — Compile

```bash
cd contracts && pnpm run compile
```

### Step 3 — Deploy

```bash
cd contracts && pnpm run deploy:arcmainnet
```

This will:
- Deploy `InvoiceRegistry` with your confirmed USDC/EURC addresses
- Deploy `PaymentEscrow` with 30 bps fee going to your deployer wallet
- Authorize the escrow in the registry
- Deploy `InvoiceNFT`
- Write addresses to `contracts/deployments/arcMainnet.json`
- Write the frontend env snippet to `contracts/deployments/arcMainnet.env`

### Step 4 — Copy env to Frontend

```bash
cp contracts/deployments/arcMainnet.env artifacts/arcpay/.env.local
```

Then restart the Vite workflow. The app automatically switches to mainnet branding when `VITE_CHAIN_ID=4564` — the TESTNET badge becomes MAINNET, and the footer shows "Arc Mainnet".

---

## Frontend Configuration

All contract addresses and chain config are driven by `artifacts/arcpay/.env.local`:

```bash
VITE_CHAIN_ID=4564                                      # 4564 = Arc Mainnet, 5042002 = Arc Testnet
VITE_INVOICE_REGISTRY_ADDRESS=0x...
VITE_PAYMENT_ESCROW_ADDRESS=0x...
VITE_INVOICE_NFT_ADDRESS=0x...
VITE_USDC_ADDRESS=0x...
VITE_EURC_ADDRESS=0x...
```

When `VITE_CHAIN_ID` is not set, the app defaults to Sepolia (11155111) and shows a "contracts not deployed" warning banner on the pay page.

---

## Contract Verification

ArcScan is Blockscout-based. Verification is done via their UI or API:

**Testnet:** https://testnet.arcscan.app  
**Mainnet:** https://arcscan.app

### Settings (both networks)

| Setting | Value |
|---|---|
| Compiler | Solidity 0.8.20 |
| Optimizer | Enabled, 200 runs |
| EVM version | Paris |

### Flatten source (required for Blockscout)

```bash
cd contracts

mkdir -p flat
npx hardhat flatten src/InvoiceRegistry.sol > flat/InvoiceRegistry.flat.sol
npx hardhat flatten src/PaymentEscrow.sol   > flat/PaymentEscrow.flat.sol
npx hardhat flatten src/InvoiceNFT.sol      > flat/InvoiceNFT.flat.sol
```

Then paste the flattened source into ArcScan's "Verify & Publish" form, or POST to:

```
POST https://arcscan.app/api/v2/smart-contracts/{address}/verification/via/flattened-code
```

---

## Post-Deployment Checklist

After deploying to mainnet:

- [ ] Verify all 3 contracts on arcscan.app
- [ ] Test end-to-end: create invoice → share pay link → approve → fundEscrow → releaseEscrow
- [ ] Check Revenue Tracker in dashboard — confirm `FeeCollected` event appears
- [ ] Update `feeTo` if needed: call `setFee(multisigAddress, 30)` as contract owner
- [ ] Publish app: use Replit Deploy for a live `.replit.app` domain
- [ ] Submit to ArcIndex: https://arcindex.xyz — the Arc ecosystem directory
- [ ] Notify Arc team for listing on the official ecosystem page at arc.network

---

## Protocol Fee Management

The fee rate and treasury address can be updated post-deploy by the contract owner:

```solidity
// PaymentEscrow.setFee(address feeTo, uint256 feeBps)
// feeBps max: 500 (5%) — hard-capped in contract
// Example: update treasury to multisig, keep 30 bps
paymentEscrow.setFee(0xYOUR_MULTISIG_ADDRESS, 30);
```

Call this from ArcScan's "Write Contract" tab (connect MetaMask as owner) or via a script:

```bash
# Update via Hardhat console (Arc Testnet)
cd contracts
npx hardhat console --network arc
> const escrow = await ethers.getContractAt("PaymentEscrow", "0xAc6F84B255910D95efC4E90D6f1dd5A3e7FCe7e2")
> await escrow.setFee("0xNEW_TREASURY", 30)
```

---

## Useful Links

| Resource | URL |
|---|---|
| Arc Testnet Explorer | https://testnet.arcscan.app |
| Arc Mainnet Explorer | https://arcscan.app |
| Arc Documentation | https://docs.arc.network |
| Circle USDC Faucet | https://faucet.circle.com |
| Circle CCTP Docs | https://developers.circle.com/stablecoins/docs/cctp-getting-started |
| ArcIndex Ecosystem | https://arcindex.xyz |
| Blockscout Verification | https://docs.blockscout.com/for-users/verifying-a-smart-contract |
