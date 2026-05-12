export const ARC_TESTNET_CHAIN_ID = "0x11D5";

export const ARC_TESTNET = {
  chainId: ARC_TESTNET_CHAIN_ID,
  chainName: "Arc Network Testnet",
  nativeCurrency: {
    name: "ARC",
    symbol: "ARC",
    decimals: 18,
  },
  rpcUrls: ["https://rpc.testnet.arc.network"],
  blockExplorerUrls: ["https://explorer.testnet.arc.network"],
};

export const ARC_MAINNET_CHAIN_ID = "0x11D4";

export const ARC_MAINNET = {
  chainId: ARC_MAINNET_CHAIN_ID,
  chainName: "Arc Network",
  nativeCurrency: {
    name: "ARC",
    symbol: "ARC",
    decimals: 18,
  },
  rpcUrls: ["https://rpc.arc.network"],
  blockExplorerUrls: ["https://explorer.arc.network"],
};

export const SUPPORTED_CHAIN_IDS = [ARC_TESTNET_CHAIN_ID, ARC_MAINNET_CHAIN_ID];

export function getChainName(chainId: string): string {
  if (chainId === ARC_TESTNET_CHAIN_ID) return "Arc Network Testnet";
  if (chainId === ARC_MAINNET_CHAIN_ID) return "Arc Network";
  const id = parseInt(chainId, 16);
  if (id === 1) return "Ethereum Mainnet";
  if (id === 137) return "Polygon";
  if (id === 11155111) return "Sepolia";
  return `Chain ${id}`;
}

export function isArcNetwork(chainId: string): boolean {
  return SUPPORTED_CHAIN_IDS.includes(chainId.toLowerCase());
}
