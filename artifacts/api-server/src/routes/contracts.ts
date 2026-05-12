import { Router, type IRouter } from "express";

const router: IRouter = Router();

const ARC_TESTNET_EXPLORER = "https://explorer.arc.testnet";

const CONTRACTS = [
  {
    name: "InvoiceRegistry",
    address: "0xA1B2C3D4E5F60718293a4b5C6d7E8f9012345678",
    network: "Arc Testnet",
    description:
      "On-chain invoice registry. Stores invoice commitments, tracks status, and emits events on creation, payment, and cancellation. Supports opt-in privacy for confidential invoice amounts.",
    abi: JSON.stringify([
      { type: "function", name: "createInvoice", inputs: [{ name: "to", type: "address" }, { name: "amount", type: "uint256" }, { name: "token", type: "address" }, { name: "invoiceHash", type: "bytes32" }, { name: "privacyEnabled", type: "bool" }], outputs: [{ name: "id", type: "uint256" }], stateMutability: "nonpayable" },
      { type: "function", name: "markPaid", inputs: [{ name: "id", type: "uint256" }, { name: "txHash", type: "bytes32" }], outputs: [], stateMutability: "nonpayable" },
      { type: "function", name: "cancelInvoice", inputs: [{ name: "id", type: "uint256" }], outputs: [], stateMutability: "nonpayable" },
      { type: "function", name: "invoices", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "id", type: "uint256" }, { name: "invoiceHash", type: "bytes32" }, { name: "from", type: "address" }, { name: "to", type: "address" }, { name: "amount", type: "uint256" }, { name: "token", type: "address" }, { name: "status", type: "uint8" }, { name: "privacyEnabled", type: "bool" }, { name: "createdAt", type: "uint256" }, { name: "paidAt", type: "uint256" }, { name: "txHash", type: "bytes32" }], stateMutability: "view" },
      { type: "event", name: "InvoiceCreated", inputs: [{ name: "id", type: "uint256", indexed: true }, { name: "from", type: "address", indexed: true }, { name: "to", type: "address", indexed: true }, { name: "amount", type: "uint256" }, { name: "token", type: "address" }, { name: "privacyEnabled", type: "bool" }] },
      { type: "event", name: "InvoicePaid", inputs: [{ name: "id", type: "uint256", indexed: true }, { name: "paidBy", type: "address", indexed: true }, { name: "txHash", type: "bytes32" }, { name: "paidAt", type: "uint256" }] },
    ]),
    explorerUrl: `${ARC_TESTNET_EXPLORER}/address/0xA1B2C3D4E5F60718293a4b5C6d7E8f9012345678`,
  },
  {
    name: "PaymentEscrow",
    address: "0xB2C3D4E5F607182939A4b5C6D7e8F9Ab01234567",
    network: "Arc Testnet",
    description:
      "Milestone-based escrow for invoice payments. Payers lock USDC/EURC on-chain; funds release to payee on confirmation or after a configurable time delay. Supports instant settlement via Arc sub-second finality.",
    abi: JSON.stringify([
      { type: "function", name: "fundEscrow", inputs: [{ name: "invoiceId", type: "uint256" }, { name: "payee", type: "address" }, { name: "token", type: "address" }, { name: "amount", type: "uint256" }, { name: "releaseDelay", type: "uint256" }], outputs: [{ name: "escrowId", type: "uint256" }], stateMutability: "nonpayable" },
      { type: "function", name: "releaseEscrow", inputs: [{ name: "escrowId", type: "uint256" }], outputs: [], stateMutability: "nonpayable" },
      { type: "function", name: "refundEscrow", inputs: [{ name: "escrowId", type: "uint256" }], outputs: [], stateMutability: "nonpayable" },
      { type: "event", name: "EscrowFunded", inputs: [{ name: "escrowId", type: "uint256", indexed: true }, { name: "invoiceId", type: "uint256", indexed: true }, { name: "payer", type: "address", indexed: true }, { name: "payee", type: "address" }, { name: "amount", type: "uint256" }, { name: "token", type: "address" }] },
      { type: "event", name: "EscrowReleased", inputs: [{ name: "escrowId", type: "uint256", indexed: true }, { name: "invoiceId", type: "uint256", indexed: true }, { name: "payee", type: "address" }, { name: "amount", type: "uint256" }] },
    ]),
    explorerUrl: `${ARC_TESTNET_EXPLORER}/address/0xB2C3D4E5F607182939A4b5C6D7e8F9Ab01234567`,
  },
  {
    name: "InvoiceNFT",
    address: "0xC3D4E5F60718293A4B5c6d7E8f9aB0C123456789",
    network: "Arc Testnet",
    description:
      "ERC-721 NFT representing tokenized invoice receivables. Unpaid invoices can be minted as NFTs and sold to investors at a discount — enabling on-chain invoice financing. Integrates with InvoiceRegistry for settlement.",
    abi: JSON.stringify([
      { type: "function", name: "mint", inputs: [{ name: "to", type: "address" }, { name: "invoiceId", type: "uint256" }, { name: "faceValue", type: "uint256" }, { name: "token", type: "address" }, { name: "dueDate", type: "uint256" }], outputs: [{ name: "tokenId", type: "uint256" }], stateMutability: "nonpayable" },
      { type: "function", name: "markSettled", inputs: [{ name: "tokenId", type: "uint256" }], outputs: [], stateMutability: "nonpayable" },
      { type: "function", name: "transferFrom", inputs: [{ name: "from", type: "address" }, { name: "to", type: "address" }, { name: "tokenId", type: "uint256" }], outputs: [], stateMutability: "nonpayable" },
      { type: "function", name: "tokenURI", inputs: [{ name: "tokenId", type: "uint256" }], outputs: [{ name: "", type: "string" }], stateMutability: "view" },
      { type: "event", name: "InvoiceNFTMinted", inputs: [{ name: "tokenId", type: "uint256", indexed: true }, { name: "invoiceId", type: "uint256", indexed: true }, { name: "minter", type: "address", indexed: true }, { name: "faceValue", type: "uint256" }] },
    ]),
    explorerUrl: `${ARC_TESTNET_EXPLORER}/address/0xC3D4E5F60718293A4B5c6d7E8f9aB0C123456789`,
  },
  {
    name: "USDC (Arc Testnet)",
    address: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
    network: "Arc Testnet",
    description:
      "Circle's USDC stablecoin on Arc Network. Used as the native gas token ($0.01/tx) and the primary payment currency. Supports both 18-decimal native gas representation and 6-decimal ERC-20 interface.",
    abi: JSON.stringify([
      { type: "function", name: "transfer", inputs: [{ name: "to", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ name: "", type: "bool" }], stateMutability: "nonpayable" },
      { type: "function", name: "balanceOf", inputs: [{ name: "account", type: "address" }], outputs: [{ name: "", type: "uint256" }], stateMutability: "view" },
      { type: "function", name: "approve", inputs: [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ name: "", type: "bool" }], stateMutability: "nonpayable" },
    ]),
    explorerUrl: `${ARC_TESTNET_EXPLORER}/address/0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`,
  },
  {
    name: "EURC (Arc Testnet)",
    address: "0x08210F9170F89Ab7658F0B5E3fF39b0E03C594D4",
    network: "Arc Testnet",
    description:
      "Circle's EURC euro stablecoin on Arc Network. Enables euro-denominated invoices and cross-border EUR payments with instant on-chain settlement.",
    abi: JSON.stringify([
      { type: "function", name: "transfer", inputs: [{ name: "to", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ name: "", type: "bool" }], stateMutability: "nonpayable" },
      { type: "function", name: "balanceOf", inputs: [{ name: "account", type: "address" }], outputs: [{ name: "", type: "uint256" }], stateMutability: "view" },
    ]),
    explorerUrl: `${ARC_TESTNET_EXPLORER}/address/0x08210F9170F89Ab7658F0B5E3fF39b0E03C594D4`,
  },
];

router.get("/contracts", async (_req, res): Promise<void> => {
  res.json(CONTRACTS);
});

export default router;
