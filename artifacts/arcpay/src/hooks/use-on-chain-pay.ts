/**
 * useOnChainPay — executes the full on-chain invoice payment flow:
 *
 * Step 1 — approve:  ERC20.approve(PaymentEscrow, amount)
 * Step 2 — fund:     PaymentEscrow.fundEscrow(invoiceId, payee, token, amount, 0)
 * Step 3 — release:  PaymentEscrow.releaseEscrow(escrowId)
 * Step 4 — mint NFT: InvoiceNFT.mint(payee, invoiceId, amount, token, dueDate)  [optional]
 */
import { useState, useCallback } from "react";
import { decodeEventLog, type TransactionReceipt } from "viem";
import {
  getPublicClient,
  getWalletClient,
  getDeployedAddresses,
  getGasOverrides,
  getExplorerUrl,
  parseStablecoin,
  contractsDeployed,
} from "@/lib/onchain";
import { PaymentEscrowABI, ERC20ABI, InvoiceNFTABI } from "@workspace/contract-abis";

const RECEIPT_OPTS = { pollingInterval: 1000, timeout: 300_000 } as const;

// Explicit gas limits — avoids relying on eth_estimateGas which can fail on
// uncommon chains, causing the transaction to be dropped from the mempool.
const GAS_LIMITS = {
  approve:      BigInt(120_000),
  fundEscrow:   BigInt(350_000),
  releaseEscrow: BigInt(300_000),
  mintNFT:      BigInt(350_000),
} as const;

function assertSuccess(receipt: TransactionReceipt, label: string) {
  if (receipt.status !== "success") {
    throw new Error(`${label} transaction reverted (tx: ${receipt.transactionHash})`);
  }
}

function humanizeError(err: unknown, txHash?: `0x${string}`): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("User rejected") || msg.includes("user rejected")) {
    return "Transaction rejected in wallet.";
  }
  if (msg.toLowerCase().includes("timed out") && txHash) {
    const explorer = getExplorerUrl();
    return `Transaction submitted but confirmation is taking longer than expected. Check status: ${explorer}/tx/${txHash}`;
  }
  if (msg.toLowerCase().includes("timed out")) {
    return "Transaction timed out. Please check your wallet for pending transactions before retrying.";
  }
  return msg;
}

export type PayStep =
  | "idle"
  | "approving"
  | "approved"
  | "funding"
  | "funded"
  | "releasing"
  | "minting"
  | "confirmed"
  | "error";

export interface TxHashes {
  approve?: `0x${string}`;
  fund?: `0x${string}`;
  release?: `0x${string}`;
  mint?: `0x${string}`;
}

export interface UseOnChainPayResult {
  step: PayStep;
  txHashes: TxHashes;
  error: string | null;
  pay: (params: {
    invoiceId: number;
    payee: `0x${string}`;
    amount: string;
    currency: "USDC" | "EURC";
    dueDate?: number;
    onSuccess?: (txHash: `0x${string}`) => void;
  }) => Promise<void>;
  reset: () => void;
  isDeployed: boolean;
}

export function useOnChainPay(): UseOnChainPayResult {
  const [step, setStep] = useState<PayStep>("idle");
  const [txHashes, setTxHashes] = useState<TxHashes>({});
  const [error, setError] = useState<string | null>(null);

  const isDeployed = contractsDeployed();

  const reset = useCallback(() => {
    setStep("idle");
    setTxHashes({});
    setError(null);
  }, []);

  const pay = useCallback(
    async ({
      invoiceId,
      payee,
      amount,
      currency,
      dueDate = 0,
      onSuccess,
    }: {
      invoiceId: number;
      payee: `0x${string}`;
      amount: string;
      currency: "USDC" | "EURC";
      dueDate?: number;
      onSuccess?: (txHash: `0x${string}`) => void;
    }) => {
      setError(null);
      setTxHashes({});

      let lastTxHash: `0x${string}` | undefined;

      try {
        const addresses = getDeployedAddresses();
        const tokenAddress = currency === "USDC" ? addresses.USDC : addresses.EURC;
        const amountBigInt = parseStablecoin(amount, 6);
        const ZERO = "0x0000000000000000000000000000000000000000";

        const walletClient = await getWalletClient();
        const publicClient = await getPublicClient();
        const [account] = await walletClient.getAddresses();
        const gasPrice = await getGasOverrides();

        // ── Step 1: Approve PaymentEscrow to pull tokens ──────────────────
        setStep("approving");
        const approveTxHash = await walletClient.writeContract({
          address: tokenAddress,
          abi: ERC20ABI,
          functionName: "approve",
          args: [addresses.PaymentEscrow, amountBigInt],
          account,
          chain: walletClient.chain,
          gas: GAS_LIMITS.approve,
          ...gasPrice,
        });
        lastTxHash = approveTxHash;
        const approveReceipt = await publicClient.waitForTransactionReceipt({ hash: approveTxHash, ...RECEIPT_OPTS });
        assertSuccess(approveReceipt, "Approve");
        setTxHashes((h) => ({ ...h, approve: approveTxHash }));
        setStep("approved");

        // ── Step 2: Fund escrow ───────────────────────────────────────────
        setStep("funding");
        const fundTxHash = await walletClient.writeContract({
          address: addresses.PaymentEscrow,
          abi: PaymentEscrowABI,
          functionName: "fundEscrow",
          args: [
            BigInt(invoiceId),
            payee,
            tokenAddress,
            amountBigInt,
            BigInt(0), // releaseDelay = 0 → payer releases immediately
          ],
          account,
          chain: walletClient.chain,
          gas: GAS_LIMITS.fundEscrow,
          ...gasPrice,
        });
        lastTxHash = fundTxHash;
        const fundReceipt = await publicClient.waitForTransactionReceipt({ hash: fundTxHash, ...RECEIPT_OPTS });
        assertSuccess(fundReceipt, "Fund escrow");
        setTxHashes((h) => ({ ...h, fund: fundTxHash }));
        setStep("funded");

        // Parse escrowId from EscrowFunded event
        let escrowId = BigInt(0);
        for (const log of fundReceipt.logs) {
          try {
            const decoded = decodeEventLog({ abi: PaymentEscrowABI, data: log.data, topics: log.topics });
            if (decoded.eventName === "EscrowFunded") {
              escrowId = (decoded.args as { escrowId: bigint }).escrowId;
              break;
            }
          } catch { /* skip non-matching logs */ }
        }
        if (escrowId === BigInt(0)) throw new Error("Could not parse escrow ID from fund transaction. Please try again.");

        // ── Step 3: Release escrow to payee ──────────────────────────────
        setStep("releasing");
        const releaseTxHash = await walletClient.writeContract({
          address: addresses.PaymentEscrow,
          abi: PaymentEscrowABI,
          functionName: "releaseEscrow",
          args: [escrowId],
          account,
          chain: walletClient.chain,
          gas: GAS_LIMITS.releaseEscrow,
          ...gasPrice,
        });
        lastTxHash = releaseTxHash;
        const releaseReceipt = await publicClient.waitForTransactionReceipt({ hash: releaseTxHash, ...RECEIPT_OPTS });
        assertSuccess(releaseReceipt, "Release escrow");
        setTxHashes((h) => ({ ...h, release: releaseTxHash }));

        // ── Step 4: Mint InvoiceNFT receipt (optional) ────────────────────
        if (addresses.InvoiceNFT !== ZERO) {
          setStep("minting");
          try {
            const mintTxHash = await walletClient.writeContract({
              address: addresses.InvoiceNFT,
              abi: InvoiceNFTABI,
              functionName: "mint",
              args: [payee, BigInt(invoiceId), amountBigInt, tokenAddress, BigInt(dueDate)],
              account,
              chain: walletClient.chain,
              gas: GAS_LIMITS.mintNFT,
              ...gasPrice,
            });
            await publicClient.waitForTransactionReceipt({ hash: mintTxHash, ...RECEIPT_OPTS });
            setTxHashes((h) => ({ ...h, mint: mintTxHash }));
          } catch {
            // NFT minting is optional — don't fail the whole flow
          }
        }

        setStep("confirmed");
        onSuccess?.(releaseTxHash);
      } catch (err: unknown) {
        setError(humanizeError(err, lastTxHash));
        setStep("error");
      }
    },
    []
  );

  return { step, txHashes, error, pay, reset, isDeployed };
}
