# ArcPay — Ecosystem Submission Materials

## ✅ 1. ArcScan Contract Verification — DONE

All three contracts are now publicly verified and readable on Arc Testnet explorer.

| Contract | Address | ArcScan Link |
|----------|---------|--------------|
| InvoiceRegistry | `0x4A807352464599388cF423da9b74Df376d3C96db` | https://testnet.arcscan.app/address/0x4A807352464599388cF423da9b74Df376d3C96db |
| PaymentEscrow | `0xfbbB261A0d5910b50d99Cce360ea129E3724E13f` | https://testnet.arcscan.app/address/0xfbbB261A0d5910b50d99Cce360ea129E3724E13f |
| InvoiceNFT | `0x860dF66Fe1d9ee4612a0cbAF331A808dF93d3Bdd` | https://testnet.arcscan.app/address/0x860dF66Fe1d9ee4612a0cbAF331A808dF93d3Bdd |

---

## 📋 2. ArcIndex.xyz Submission

**URL:** https://arcindex.xyz/submit  
**Action required:** Connect your wallet at that URL, then paste the fields below.

### Project Name
```
ArcPay
```

### Short Description (max 400 chars)
```
Cross-border stablecoin invoice and payment platform built on Arc Network. Businesses create USDC/EURC invoices and share a pay link. Payers settle in three MetaMask clicks via an escrow smart contract — no ETH needed, gas paid in USDC.
```

### Full Description (max 5000 chars)
```
ArcPay is a cross-border invoice and payment platform purpose-built on Arc Network, Circle's stablecoin-native L1 blockchain.

WHAT IT DOES
Businesses create invoices denominated in USDC or EURC and share a shareable payment link (/pay/:id). Payers connect MetaMask, approve the stablecoin spend, fund the escrow, and release payment — three on-chain steps, sub-second finality, gas paid in USDC at ~$0.01/tx.

SMART CONTRACTS (all verified on ArcScan)
• InvoiceRegistry — stores invoice commitments on-chain with privacy flag support
• PaymentEscrow — escrow with configurable release delay (set to 0 for instant settlement)
• InvoiceNFT (ARCINV) — ERC-721 tokens representing receivable invoices for DeFi financing

KEY FEATURES
• Invoice creation with title, amount, currency (USDC/EURC), recipient address, due date
• Privacy mode — hides invoice amount on the pay page (stored off-chain only)
• Invoice NFT — tokenize a receivable so it can be sold/financed at a discount
• Dashboard — total received/sent/pending stats and live activity feed
• Pay page — shareable checkout URL, wallet balance display, step-by-step on-chain flow
• Aging labels — shows due-date countdown (e.g. "3d left", "due today", "2d overdue")
• Explorer links — every tx links directly to testnet.arcscan.app

ARCHITECTURE
Arc Network is the ideal layer for ArcPay because:
1. USDC is native gas — payers never need ETH; stablecoin-only UX end to end
2. Sub-second finality — payment confirmation is instant
3. Opt-in privacy — amounts can be confidential for sensitive B2B invoices
4. Circle ecosystem — native USDC/EURC, CCTP bridge, and Unified Balance integration path

CONTRACTS ON ARC TESTNET
• InvoiceRegistry: 0x4A807352464599388cF423da9b74Df376d3C96db
• PaymentEscrow: 0xfbbB261A0d5910b50d99Cce360ea129E3724E13f
• InvoiceNFT: 0x860dF66Fe1d9ee4612a0cbAF331A808dF93d3Bdd
```

### Category
```
Payments
```

### Website URL
```
https://<your-replit-app>.replit.app
```
*(Replace with your published .replit.app URL)*

### Contract Address (optional field)
```
0x4A807352464599388cF423da9b74Df376d3C96db
```

---

## 📧 3. Arc.network Official Ecosystem Listing

**How to reach them:** Use the contact / partner form at https://www.arc.network or email the Arc developer relations team. Subject line and message ready to copy below.

### Subject
```
[Builder Submission] ArcPay — Stablecoin Invoice & Payment Platform on Arc Testnet
```

### Message
```
Hi Arc Team,

I'd like to submit ArcPay for listing on the Arc ecosystem page (arc.network/ecosystem).

WHAT IS ARCPAY?
ArcPay is a cross-border invoice and payment platform built natively on Arc Network. Businesses create USDC/EURC invoices and share a payment link. Payers settle in three MetaMask clicks through an on-chain escrow — no ETH required, gas paid in USDC at ~$0.01 per transaction.

WHY ARC?
ArcPay is designed specifically around Arc's core primitives:
• USDC as native gas — pure stablecoin UX with no ETH dependency
• Sub-second finality — instant payment confirmation on release
• Opt-in privacy — confidential invoice amounts for sensitive B2B use cases
• Circle ecosystem — built to integrate CCTP and Unified Balance for cross-chain settlement

DEPLOYMENT (Arc Testnet — all contracts verified on ArcScan)
• InvoiceRegistry: 0x4A807352464599388cF423da9b74Df376d3C96db
  https://testnet.arcscan.app/address/0x4A807352464599388cF423da9b74Df376d3C96db

• PaymentEscrow: 0xfbbB261A0d5910b50d99Cce360ea129E3724E13f
  https://testnet.arcscan.app/address/0xfbbB261A0d5910b50d99Cce360ea129E3724E13f

• InvoiceNFT (ARCINV): 0x860dF66Fe1d9ee4612a0cbAF331A808dF93d3Bdd
  https://testnet.arcscan.app/address/0x860dF66Fe1d9ee4612a0cbAF331A808dF93d3Bdd

LIVE APP
https://<your-replit-app>.replit.app

CATEGORY
Payments / Fintech / Infrastructure

I'm happy to provide more details, a demo, or answer any technical questions.

Best regards,
[Your name]
```

---

## 📌 4. Submit a Public Tag on ArcScan (optional but recommended)

Adds a human-readable label to your contract addresses in ArcScan search results.

URL: https://testnet.arcscan.app/public-tags/submit

Submit three tags:
| Address | Tag | Website |
|---------|-----|---------|
| `0x4A807352464599388cF423da9b74Df376d3C96db` | ArcPay: InvoiceRegistry | your app URL |
| `0xfbbB261A0d5910b50d99Cce360ea129E3724E13f` | ArcPay: PaymentEscrow | your app URL |
| `0x860dF66Fe1d9ee4612a0cbAF331A808dF93d3Bdd` | ArcPay: InvoiceNFT | your app URL |
