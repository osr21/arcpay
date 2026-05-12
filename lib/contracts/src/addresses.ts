export interface ContractAddresses {
  InvoiceRegistry: `0x${string}`;
  PaymentEscrow: `0x${string}`;
  InvoiceNFT: `0x${string}`;
  USDC: `0x${string}`;
  EURC: `0x${string}`;
}

/**
 * Known stablecoin addresses per chain.
 * Contract addresses (InvoiceRegistry, PaymentEscrow, InvoiceNFT) are filled
 * at deploy time — set VITE_* env vars in your .env.local after running the
 * Hardhat deploy script.
 */
export const KNOWN_TOKENS: Record<number, Pick<ContractAddresses, "USDC" | "EURC">> = {
  // Ethereum Sepolia testnet (Circle's official addresses)
  11155111: {
    USDC: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
    EURC: "0x08210F9170F89Ab7658F0B5E3fF39b0E03C594D4",
  },
  // Arc Network Testnet (chain ID TBC — update when Arc publishes it)
  4565: {
    USDC: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238", // placeholder — replace with Arc USDC
    EURC: "0x08210F9170F89Ab7658F0B5E3fF39b0E03C594D4", // placeholder — replace with Arc EURC
  },
  // Local Hardhat node
  31337: {
    USDC: "0x0000000000000000000000000000000000000000", // set after local deploy
    EURC: "0x0000000000000000000000000000000000000000",
  },
};

export const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000" as const;

/** USDC/EURC both use 6 decimals on all supported chains */
export const USDC_DECIMALS = 6;
export const EURC_DECIMALS = 6;

/** Parse a human-readable amount (e.g. "100.50") to stablecoin base units (bigint) */
export function parseStablecoin(amount: string | number, decimals = 6): bigint {
  const str = String(amount);
  const [whole, frac = ""] = str.split(".");
  const fracPadded = frac.slice(0, decimals).padEnd(decimals, "0");
  return BigInt(whole || "0") * BigInt(10 ** decimals) + BigInt(fracPadded || "0");
}

/** Format bigint stablecoin base units to a human-readable string */
export function formatStablecoin(amount: bigint, decimals = 6): string {
  const divisor = BigInt(10 ** decimals);
  const whole = amount / divisor;
  const frac = amount % divisor;
  const fracStr = frac.toString().padStart(decimals, "0").replace(/0+$/, "");
  return fracStr ? `${whole}.${fracStr}` : whole.toString();
}
