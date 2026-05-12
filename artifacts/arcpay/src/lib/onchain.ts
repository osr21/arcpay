/**
 * Viem client helpers for ArcPay on-chain interactions.
 * Creates a public (read) and wallet (write) client from window.ethereum.
 */
import {
  createPublicClient,
  createWalletClient,
  custom,
  http,
  type PublicClient,
  type WalletClient,
  type Chain,
} from "viem";
import { sepolia, hardhat } from "viem/chains";

// Arc Network Testnet chain definition
export const arcTestnet: Chain = {
  id: 5042002,
  name: "Arc Network Testnet",
  nativeCurrency: { name: "USDC", symbol: "USDC", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://rpc.testnet.arc.network"] },
  },
  blockExplorers: {
    default: { name: "ArcScan", url: "https://testnet.arcscan.app" },
  },
  testnet: true,
};

export const arcMainnet: Chain = {
  id: 4564,
  name: "Arc Network",
  nativeCurrency: { name: "ARC", symbol: "ARC", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://rpc.arc.network"] },
  },
  blockExplorers: {
    default: { name: "Arc Explorer", url: "https://explorer.arc.network" },
  },
};

const SUPPORTED_CHAINS: Chain[] = [arcTestnet, arcMainnet, sepolia, hardhat];

function getChainById(chainId: number): Chain {
  return SUPPORTED_CHAINS.find((c) => c.id === chainId) ?? sepolia;
}

type EIP1193Provider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};

function getProvider(): EIP1193Provider {
  const win = window as unknown as { ethereum?: EIP1193Provider };
  if (!win.ethereum) throw new Error("No wallet detected. Install MetaMask.");
  return win.ethereum;
}

/** Read-only client — uses the wallet's current RPC */
export async function getPublicClient(): Promise<PublicClient> {
  const provider = getProvider();
  const chainIdHex = (await provider.request({ method: "eth_chainId" })) as string;
  const chainId = parseInt(chainIdHex, 16);
  const chain = getChainById(chainId);
  return createPublicClient({ chain, transport: http(chain.rpcUrls.default.http[0]) });
}

/** Write client — uses window.ethereum for signing */
export async function getWalletClient(): Promise<WalletClient> {
  const provider = getProvider();
  const chainIdHex = (await provider.request({ method: "eth_chainId" })) as string;
  const chainId = parseInt(chainIdHex, 16);
  const chain = getChainById(chainId);
  return createWalletClient({ chain, transport: custom(provider as Parameters<typeof custom>[0]) });
}

/** Read the USDC (or EURC) balance of an address */
export async function getTokenBalance(
  tokenAddress: `0x${string}`,
  account: `0x${string}`
): Promise<bigint> {
  const client = await getPublicClient();
  const result = await client.readContract({
    address: tokenAddress,
    abi: [
      {
        type: "function",
        name: "balanceOf",
        inputs: [{ name: "account", type: "address" }],
        outputs: [{ type: "uint256" }],
        stateMutability: "view",
      },
    ] as const,
    functionName: "balanceOf",
    args: [account],
  });
  return result as bigint;
}

/** Deployed chain ID as a number (from VITE_CHAIN_ID, defaults to Sepolia) */
export function getDeployedChainId(): number {
  return parseInt(import.meta.env.VITE_CHAIN_ID ?? "11155111", 10);
}

/** Deployed chain ID as a 0x hex string (for wallet_switchEthereumChain) */
export function getDeployedChainIdHex(): string {
  return `0x${getDeployedChainId().toString(16)}`;
}

/** Human-readable name of the deployed chain */
export function getDeployedChainName(): string {
  const id = getDeployedChainId();
  if (id === 5042002) return "Arc Network Testnet";
  if (id === 4564) return "Arc Network";
  if (id === 11155111) return "Sepolia Testnet";
  if (id === 1) return "Ethereum Mainnet";
  if (id === 31337) return "Hardhat (Local)";
  return `Chain ${id}`;
}

/** Block explorer base URL for the deployed chain */
export function getExplorerUrl(): string {
  const id = getDeployedChainId();
  if (id === 5042002) return "https://testnet.arcscan.app";
  if (id === 4564) return "https://arcscan.app";
  if (id === 11155111) return "https://sepolia.etherscan.io";
  if (id === 1) return "https://etherscan.io";
  return "https://sepolia.etherscan.io";
}

/** wallet_addEthereumChain params for the deployed chain */
export function getDeployedChainParams() {
  const id = getDeployedChainId();
  if (id === 5042002) return {
    chainId: "0x4cef52",
    chainName: "Arc Network Testnet",
    nativeCurrency: { name: "USDC", symbol: "USDC", decimals: 18 },
    rpcUrls: ["https://rpc.testnet.arc.network"],
    blockExplorerUrls: ["https://testnet.arcscan.app"],
  };
  if (id === 11155111) return {
    chainId: "0xaa36a7",
    chainName: "Sepolia Testnet",
    nativeCurrency: { name: "Sepolia ETH", symbol: "ETH", decimals: 18 },
    rpcUrls: ["https://ethereum-sepolia-rpc.publicnode.com"],
    blockExplorerUrls: ["https://sepolia.etherscan.io"],
  };
  return null;
}

/** Get contract addresses from Vite env vars (set after deployment) */
export function getDeployedAddresses() {
  return {
    InvoiceRegistry: (import.meta.env.VITE_INVOICE_REGISTRY_ADDRESS ?? "0x0000000000000000000000000000000000000000") as `0x${string}`,
    PaymentEscrow:   (import.meta.env.VITE_PAYMENT_ESCROW_ADDRESS   ?? "0x0000000000000000000000000000000000000000") as `0x${string}`,
    InvoiceNFT:      (import.meta.env.VITE_INVOICE_NFT_ADDRESS      ?? "0x0000000000000000000000000000000000000000") as `0x${string}`,
    USDC:            (import.meta.env.VITE_USDC_ADDRESS             ?? "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238") as `0x${string}`,
    EURC:            (import.meta.env.VITE_EURC_ADDRESS             ?? "0x08210F9170F89Ab7658F0B5E3fF39b0E03C594D4") as `0x${string}`,
  };
}

export function contractsDeployed(): boolean {
  const addrs = getDeployedAddresses();
  return addrs.InvoiceRegistry !== "0x0000000000000000000000000000000000000000";
}

/**
 * Returns EIP-1559 gas overrides with a 3× multiplier on the live base fee.
 * Arc Testnet has sub-second block times — if a tx is still pending after 1s
 * the gas price is almost certainly below the mempool minimum.
 * We also fetch gasPrice directly as a secondary source since estimateFeesPerGas
 * can return stale values on lesser-known chains.
 */
export async function getGasOverrides(): Promise<{
  maxFeePerGas: bigint;
  maxPriorityFeePerGas: bigint;
}> {
  try {
    const publicClient = await getPublicClient();

    // Fetch both independently and take the max for safety
    const [fees, gasPrice] = await Promise.all([
      publicClient.estimateFeesPerGas().catch(() => null),
      publicClient.getGasPrice().catch(() => null),
    ]);

    const baseFee = fees?.maxFeePerGas ?? gasPrice ?? BigInt(20e9);
    const priority = fees?.maxPriorityFeePerGas ?? BigInt(2e9);

    return {
      maxFeePerGas: baseFee * 3n,
      maxPriorityFeePerGas: priority * 3n,
    };
  } catch {
    // Fallback: 150 Gwei max fee, 6 Gwei priority
    return { maxFeePerGas: BigInt(150e9), maxPriorityFeePerGas: BigInt(6e9) };
  }
}

/** Parse a human amount string to stablecoin base units (6 decimals) */
export function parseStablecoin(amount: string | number, decimals = 6): bigint {
  const str = String(amount);
  const [whole, frac = ""] = str.split(".");
  const fracPadded = frac.slice(0, decimals).padEnd(decimals, "0");
  return BigInt(whole || "0") * BigInt(10 ** decimals) + BigInt(fracPadded || "0");
}

/** Format bigint base units to human readable (e.g. 1000000n → "1.00") */
export function formatStablecoin(amount: bigint, decimals = 6): string {
  const divisor = BigInt(10 ** decimals);
  const whole = amount / divisor;
  const frac = (amount % divisor).toString().padStart(decimals, "0");
  const trimmed = frac.replace(/0+$/, "");
  return trimmed ? `${whole}.${trimmed}` : whole.toString();
}
