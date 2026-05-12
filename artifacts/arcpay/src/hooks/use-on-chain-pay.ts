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

function assertSuccess(receipt: TransactionReceipt, label: string) {
  if (receipt.status !== "success") {
    throw new Error(`${label} transaction reverted (tx: ${receipt.transactionHash})`);
  }
}

import {
  getPublicClient,
  getWalletClient,
  getDeployedAddresses,
  getGasOverrides,
  parseStablecoin,
  contractsDeployed,
} from "@/lib/onchain";
import { PaymentEscrowABI, ERC20ABI, InvoiceNFTABI } from "@workspace/contract-abis";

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

      try {
        const addresses = getDeployedAddresses();
        const tokenAddress = currency === "USDC" ? addresses.USDC : addresses.EURC;
        const amountBigInt = parseStablecoin(amount, 6);
        const ZERO = "0x0000000000000000000000000000000000000000";

        const walletClient = await getWalletClient();
        const publicClient = await getPublicClient();
        const [account] = await walletClient.getAddresses();
        const gas = await getGasOverrides();

        // ── Step 1: Approve PaymentEscrow to pull tokens ──────────────────
        setStep("approving");
        const approveTxHash = await walletClient.writeContract({
          address: tokenAddress,
          abi: ERC20ABI,
          functionName: "approve",
          args: [addresses.PaymentEscrow, amountBigInt],
          account,
          chain: walletClient.chain,
          ...gas,
        });
        const approveReceipt = await publicClient.waitForTransactionReceipt({ hash: approveTxHash, pollingInterval: 1500, timeout: 90_000 });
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
          ...gas,
        });
        const fundReceipt = await publicClient.waitForTransactionReceipt({ hash: fundTxHash, pollingInterval: 1500, timeout: 90_000 });
        assertSuccess(fundReceipt, "Fund escrow");
        setTxHashes((h) => ({ ...h, fund: fundTxHash }));
        setStep("funded");

        // Parse escrowId from EscrowFunded event
        let escrowId = BigInt(1);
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
          } catch { /* skip non-matching logs */ }
        }

        // ── Step 3: Release escrow to payee ──────────────────────────────
        setStep("releasing");
        const releaseTxHash = await walletClient.writeContract({
          address: addresses.PaymentEscrow,
          abi: PaymentEscrowABI,
          functionName: "releaseEscrow",
          args: [escrowId],
          account,
          chain: walletClient.chain,
          ...gas,
        });
        const releaseReceipt = await publicClient.waitForTransactionReceipt({ hash: releaseTxHash, pollingInterval: 1500, timeout: 90_000 });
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
              args: [
                payee,
                BigInt(invoiceId),
                amountBigInt,
                tokenAddress,
                BigInt(dueDate),
              ],
              account,
              chain: walletClient.chain,
              ...gas,
            });
            await publicClient.waitForTransactionReceipt({ hash: mintTxHash, pollingInterval: 1500, timeout: 90_000 });
            setTxHashes((h) => ({ ...h, mint: mintTxHash }));
          } catch {
            // NFT minting is optional — don't fail the whole flow
          }
        }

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
