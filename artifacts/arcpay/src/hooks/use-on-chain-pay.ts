/**
 * useOnChainPay — executes the full on-chain invoice payment flow:
 *
 * Step 1 — approve:  ERC20.approve(PaymentEscrow, amount)
 * Step 2 — fund:     PaymentEscrow.fundEscrow(invoiceId, payee, token, amount, 0)
 * Step 3 — release:  PaymentEscrow.releaseEscrow(escrowId)  [payer releases immediately]
 */
import { useState, useCallback } from "react";
import { decodeEventLog } from "viem";
import {
  getPublicClient,
  getWalletClient,
  getDeployedAddresses,
  parseStablecoin,
  contractsDeployed,
} from "@/lib/onchain";
import { PaymentEscrowABI, ERC20ABI } from "@workspace/contract-abis";

export type PayStep =
  | "idle"
  | "approving"
  | "approved"
  | "funding"
  | "funded"
  | "releasing"
  | "confirmed"
  | "error";

export interface TxHashes {
  approve?: `0x${string}`;
  fund?: `0x${string}`;
  release?: `0x${string}`;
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
      onSuccess,
    }: {
      invoiceId: number;
      payee: `0x${string}`;
      amount: string;
      currency: "USDC" | "EURC";
      onSuccess?: (txHash: `0x${string}`) => void;
    }) => {
      setError(null);
      setTxHashes({});

      try {
        const addresses = getDeployedAddresses();
        const tokenAddress = currency === "USDC" ? addresses.USDC : addresses.EURC;
        const amountBigInt = parseStablecoin(amount, 6);

        const walletClient = await getWalletClient();
        const publicClient = await getPublicClient();
        const [account] = await walletClient.getAddresses();

        // ── Step 1: Approve PaymentEscrow to pull tokens ──────────────────────
        setStep("approving");
        const approveTxHash = await walletClient.writeContract({
          address: tokenAddress,
          abi: ERC20ABI,
          functionName: "approve",
          args: [addresses.PaymentEscrow, amountBigInt],
          account,
          chain: walletClient.chain,
        });
        await publicClient.waitForTransactionReceipt({ hash: approveTxHash });
        setTxHashes((h) => ({ ...h, approve: approveTxHash }));
        setStep("approved");

        // ── Step 2: Fund escrow ────────────────────────────────────────────────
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
        });
        const fundReceipt = await publicClient.waitForTransactionReceipt({
          hash: fundTxHash,
        });
        setTxHashes((h) => ({ ...h, fund: fundTxHash }));
        setStep("funded");

        // Parse escrowId from EscrowFunded event in the receipt logs
        let escrowId = BigInt(0);
        for (const log of fundReceipt.logs) {
          try {
            const decoded = decodeEventLog({
              abi: PaymentEscrowABI,
              data: log.data,
              topics: log.topics,
            });
            if (decoded.eventName === "EscrowFunded") {
              const args = decoded.args as { escrowId: bigint };
              escrowId = args.escrowId;
              break;
            }
          } catch {
            // skip unrelated logs
          }
        }

        // ── Step 3: Release escrow to payee ───────────────────────────────────
        setStep("releasing");
        const releaseTxHash = await walletClient.writeContract({
          address: addresses.PaymentEscrow,
          abi: PaymentEscrowABI,
          functionName: "releaseEscrow",
          args: [escrowId],
          account,
          chain: walletClient.chain,
        });
        await publicClient.waitForTransactionReceipt({ hash: releaseTxHash });
        setTxHashes((h) => ({ ...h, release: releaseTxHash }));
        setStep("confirmed");

        onSuccess?.(releaseTxHash);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        setError(
          msg.includes("User rejected") || msg.includes("user rejected")
            ? "Transaction rejected in wallet."
            : msg
        );
        setStep("error");
      }
    },
    []
  );

  return { step, txHashes, error, pay, reset, isDeployed };
}
