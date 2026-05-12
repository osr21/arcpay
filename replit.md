# ArcPay

A cross-border stablecoin invoice and payment platform built on Arc Network (EVM-compatible L1). Businesses create and share invoices denominated in USDC or EURC; payers settle them on-chain in three MetaMask clicks via an escrow smart contract.

## Run & Operate

- `pnpm --filter @workspace/arcpay run dev` — frontend (Vite, port from `$PORT`)
- `pnpm --filter @workspace/api-server run dev` — API server (port 5000 / 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

### Smart contracts
- `cd contracts && pnpm run compile` — compile Solidity with Hardhat
- `cd contracts && pnpm run deploy:local` — deploy to local Hardhat node (needs `pnpm run node` first)
- `cd contracts && pnpm run deploy:sepolia` — deploy to Ethereum Sepolia testnet
- `cd contracts && pnpm run deploy:arc` — deploy to Arc Network Testnet
- After deploying: `cp contracts/deployments/<network>.env artifacts/arcpay/.env.local`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite 7, Tailwind CSS v4, Wouter, TanStack Query
- On-chain: viem ^2.48.11, MetaMask / EIP-1193 wallet
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Contracts: Hardhat 2.28, Solidity 0.8.20, ethers v6

## Where things live

| What | Path |
|------|------|
| Frontend app | `artifacts/arcpay/src/` |
| Solidity contracts | `contracts/src/` |
| Compiled contract ABIs | `contracts/artifacts/` (Hardhat output) |
| ABI TypeScript lib | `lib/contracts/src/` → `@workspace/contract-abis` |
| On-chain helpers (viem clients) | `artifacts/arcpay/src/lib/onchain.ts` |
| Payment hook (approve→fund→release) | `artifacts/arcpay/src/hooks/use-on-chain-pay.ts` |
| Token balance hook | `artifacts/arcpay/src/hooks/use-token-balance.ts` |
| Wallet context (EIP-1193) | `artifacts/arcpay/src/contexts/wallet-context.tsx` |
| Arc chain constants | `artifacts/arcpay/src/lib/arc-chain.ts` |
| DB schema | `lib/db/src/schema.ts` |
| OpenAPI spec | `lib/api-spec/openapi.yaml` |
| API routes | `artifacts/api-server/src/routes/` |
| Deploy script | `contracts/scripts/deploy.ts` |

## Architecture decisions

- **Contract-first escrow**: payer → `approve` → `fundEscrow` → `releaseEscrow`. The escrow gives the payer a dispute window (configurable `releaseDelay`); setting it to 0 gives instant settlement.
- **InvoiceRegistry takes USDC/EURC as constructor params** (not hardcoded), so the same contract code deploys to any network with any stablecoin addresses.
- **ABIs are hand-typed TypeScript `as const` arrays** in `lib/contracts/src/abis.ts` — avoids JSON imports and works with Vite's module graph. When Hardhat compiles, the artifacts JSON at `contracts/artifacts/src/*.sol/*.json` can be used to verify accuracy.
- **`@workspace/contract-abis`** is a composite lib package (like `api-client-react`) — arcpay imports it directly from source via workspace symlink; no build step required during dev.
- **Env-driven addresses**: `VITE_INVOICE_REGISTRY_ADDRESS` etc. in `.env.local` — zero-config when not set (shows deploy warning banner); filled in automatically by the deploy script output.

## Product

- **Invoice creation** (`/invoices/new`): fill title, amount, currency (USDC/EURC), recipient address, due date, optional privacy flag
- **Invoice list** (`/invoices`): filterable table with status badges and share links
- **Pay page** (`/pay/:id`): shareable checkout URL with 3-step on-chain flow — connect wallet → approve → fund escrow → release — with per-step MetaMask prompts and live tx links
- **Dashboard** (`/`): summary cards (total invoiced, paid, pending) + recent activity feed
- **Privacy mode**: hides amount on the pay page; amount is stored off-chain only

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Deployments

### Sepolia Testnet
- InvoiceRegistry: `0xa77710C5d06A829809b8149C602C71654a9F40bD`
- PaymentEscrow: `0xC45A6938Fd656Ed48021A6C611396BF18b3C8EaA`
- InvoiceNFT: `0x1e7e5166029e287ca6264456b88d200d1118289D`
- USDC: `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` (Circle)
- EURC: `0x08210F9170F89Ab7658F0B5E3fF39b0E03C594D4` (Circle)

### Arc Network Testnet (chain ID 5042002, 0x4cef52)
- InvoiceRegistry: `0x64D160b7E91e78e52dFc0e8829640E32A919164C`
- PaymentEscrow: `0xAc6F84B255910D95efC4E90D6f1dd5A3e7FCe7e2` (v3 — 30 bps protocol fee, feeTo=deployer, try/catch on markPaid)
- InvoiceNFT: `0x6F80056564491425273A6a481EcC5DAea9D57f23`
- USDC: `0x3600000000000000000000000000000000000000` (native system contract, ERC-20 interface, 6 decimals)
- EURC: `0x89B50855Aa3bE2F677cD6303Cec089B5F319D72a` (Circle)
- Explorer: https://testnet.arcscan.app
- Faucet: https://faucet.circle.com (select Arc Testnet, 20 USDC / 2 hrs)

## Gotchas

- `HARDHAT_DISABLE_TELEMETRY_PROMPT=true` required when running `hardhat compile` non-interactively (e.g. in bash without a TTY)
- `contracts` workspace package is named `@workspace/hardhat-contracts`; the ABI lib is `@workspace/contract-abis`
- Vite `fs.strict: true` — workspace lib packages resolve fine via pnpm symlinks but the Vite dev server must be restarted after adding a new workspace dep
- `lib/contracts/src/addresses.ts` deliberately has **no** `import.meta.env` — that stays in `artifacts/arcpay/src/lib/onchain.ts` (Vite-only)
- Arc Network chain IDs: Mainnet `0x11D4` (4564), Testnet `0x11D5` (4565) — confirm with Arc team before mainnet deploy
- Sepolia USDC: `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`, EURC: `0x08210F9170F89Ab7658F0B5E3fF39b0E03C594D4`

## Pointers

- See `DEPLOYMENT.md` for the full step-by-step testnet deploy guide
- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- Hardhat compile output: `contracts/artifacts/src/<Contract>.sol/<Contract>.json`
- After deploying, copy `contracts/deployments/<network>.env` → `artifacts/arcpay/.env.local` and restart Vite
