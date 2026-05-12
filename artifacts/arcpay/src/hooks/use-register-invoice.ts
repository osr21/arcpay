/**
 * useRegisterInvoice — optionally registers a freshly created invoice on-chain.
 *
 * Called after the off-chain DB creation succeeds. If contracts aren't deployed
 * or the wallet isn't connected, this silently skips — on-chain registration
 * is an enhancement, never a blocker.
 */
import { useState, useCallback } from "react";
import { keccak256, encodePacked } from "viem";
import {
  getWalletClient,
  getPublicClient,
  getDeployedAddresses,
  getGasOverrides,
  parseStablecoin,
  contractsDeployed,
} from "@/lib/onchain";
import { InvoiceRegistryABI } from "@workspace/contract-abis";

export interface OnChainRegistration {
  txHash: `0x${string}`;
  onChainId: bigint;
}

export interface UseRegisterInvoiceResult {
  isRegistering: boolean;
  registration: OnChainRegistration | null;
  error: string | null;
  register: (params: {
    dbId: number;
    invoiceNumber: string;
    fromAddress: string;
    toAddress: string;
    amount: string;
    currency: "USDC" | "EURC";
    privacyEnabled: boolean;
  }) => Promise<OnChainRegistration | null>;
  reset: () => void;
}

export function useRegisterInvoice(): UseRegisterInvoiceResult {
  const [isRegistering, setIsRegistering] = useState(false);
  const [registration, setRegistration] = useState<OnChainRegistration | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reset = useCallback(() => {
    setIsRegistering(false);
    setRegistration(null);
    setError(null);
  }, []);

  const register = useCallback(async ({
    dbId,
    invoiceNumber,
    fromAddress,
    toAddress,
    amount,
    currency,
    privacyEnabled,
  }: {
    dbId: number;
    invoiceNumber: string;
    fromAddress: string;
    toAddress: string;
    amount: string;
    currency: "USDC" | "EURC";
    privacyEnabled: boolean;
  }): Promise<OnChainRegistration | null> => {
    // Silently skip if contracts aren't deployed or addresses are missing
    if (!contractsDeployed()) return null;
    if (!fromAddress || !toAddress) return null;

    setIsRegistering(true);
    setError(null);

    try {
      const addresses = getDeployedAddresses();
      const tokenAddress = currency === "USDC" ? addresses.USDC : addresses.EURC;
      const amountBigInt = parseStablecoin(amount, 6);

      // Compute invoice hash: keccak256(dbId + invoiceNumber)
      const invoiceHash = keccak256(
        encodePacked(["uint256", "string"], [BigInt(dbId), invoiceNumber])
      );

      const walletClient = await getWalletClient();
      const publicClient = await getPublicClient();
      const [account] = await walletClient.getAddresses();
      const gas = await getGasOverrides();

      const txHash = await walletClient.writeContract({
        address: addresses.InvoiceRegistry,
        abi: InvoiceRegistryABI,
        functionName: "createInvoice",
        args: [
          toAddress as `0x${string}`,
          amountBigInt,
          tokenAddress,
          invoiceHash,
          privacyEnabled,
        ],
        account,
        chain: walletClient.chain,
        gas: BigInt(250_000),
        ...gas,
      });

      const receipt = await publicClient.waitForTransactionReceipt({
        hash: txHash,
        pollingInterval: 1000,
        timeout: 300_000,
      });

      // Parse InvoiceCreated event to get on-chain ID
      let onChainId = BigInt(0);
      const { decodeEventLog } = await import("viem");
      for (const log of receipt.logs) {
        try {
          const decoded = decodeEventLog({
            abi: InvoiceRegistryABI,
            data: log.data,
            topics: log.topics,
          });
          if (decoded.eventName === "InvoiceCreated") {
            const args = decoded.args as { id: bigint };
            onChainId = args.id;
            break;
          }
        } catch { /* skip non-matching logs */ }
      }

      const result: OnChainRegistration = { txHash, onChainId };
      setRegistration(result);
      return result;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      // Don't surface user rejections as errors — they just opted out
      if (!msg.includes("User rejected") && !msg.includes("user rejected")) {
        setError(msg);
      }
      return null;
    } finally {
      setIsRegistering(false);
    }
  }, []);

  return { isRegistering, registration, error, register, reset };
}
