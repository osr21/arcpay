import { useGetInvoice, usePayInvoice, getGetInvoiceQueryKey } from "@workspace/api-client-react";
import { useRoute } from "wouter";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate, truncateAddress } from "@/lib/utils";
import {
  Loader2, Shield, Hexagon, CheckCircle2, ArrowRight,
  AlertTriangle, Wallet, ExternalLink, RefreshCw,
} from "lucide-react";
import { InvoiceStatusBadge } from "@/components/invoice-status-badge";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useWallet } from "@/contexts/wallet-context";
import { useOnChainPay, type PayStep } from "@/hooks/use-on-chain-pay";
import { useTokenBalance } from "@/hooks/use-token-balance";
import { contractsDeployed } from "@/lib/onchain";

// ── Labels for each step ─────────────────────────────────────────────────────

const STEP_BUTTON_LABEL: Partial<Record<PayStep, string>> = {
  approving: "Step 1/3 — Approving...",
  approved: "Step 2/3 — Funding escrow...",
  funding: "Step 2/3 — Funding escrow...",
  funded: "Step 3/3 — Releasing...",
  releasing: "Step 3/3 — Releasing...",
};

const ALL_STEPS: PayStep[] = ["approving", "approved", "funding", "funded", "releasing", "confirmed"];

const STEP_LABEL: Record<PayStep, string> = {
  idle: "",
  approving: "Approve USDC spending",
  approved: "USDC approved",
  funding: "Lock funds in escrow",
  funded: "Escrow funded",
  releasing: "Release to payee",
  confirmed: "Payment confirmed",
  error: "",
};

// ── Component ─────────────────────────────────────────────────────────────────

export default function PayPage() {
  const [, params] = useRoute("/pay/:id");
  const id = params?.id ? parseInt(params.id, 10) : 0;
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { address, isConnected, isArcChain, connect, switchToArc } = useWallet();
  const { step, txHashes, error, pay, reset, isDeployed } = useOnChainPay();

  const { data: invoice, isLoading } = useGetInvoice(id, {
    query: { enabled: !!id, queryKey: getGetInvoiceQueryKey(id) },
  });

  const currency = (invoice?.currency ?? "USDC") as "USDC" | "EURC";
  const { formatted: balance, isLoading: isBalanceLoading, refetch: refetchBalance } =
    useTokenBalance(address as `0x${string}` | null, currency);

  const payInvoice = usePayInvoice();
  const isPaying = ["approving", "approved", "funding", "funded", "releasing"].includes(step);

  const isContractsDeployed = contractsDeployed();

  const explorerBase = isArcChain
    ? "https://explorer.testnet.arc.network/tx/"
    : "https://sepolia.etherscan.io/tx/";

  const handlePay = async () => {
    if (!invoice || !address) return;
    if (step === "error") { reset(); return; }

    await pay({
      invoiceId: invoice.id,
      payee: invoice.fromAddress as `0x${string}`,
      amount: invoice.amount,
      currency,
      onSuccess: (txHash) => {
        payInvoice.mutate(
          { id, data: { fromAddress: address, txHash, sourceChain: "arc" } },
          {
            onSuccess: (data) => {
              queryClient.setQueryData(getGetInvoiceQueryKey(id), data);
              refetchBalance();
              toast({
                title: "Payment settled on-chain",
                description: "Transaction confirmed. Invoice marked as paid.",
              });
            },
          }
        );
      },
    });
  };

  // ── Loading ────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle>Invoice Not Found</CardTitle>
            <CardDescription>This invoice does not exist or has been removed.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const insufficientBalance = balance !== null && parseFloat(balance) < parseFloat(invoice.amount);
  const stepIndex = ALL_STEPS.indexOf(step);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-secondary/30 flex flex-col">
      {/* Header */}
      <header className="bg-background border-b py-4 px-6 flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <Hexagon className="h-6 w-6 text-primary fill-primary/20" />
          <span className="font-sans font-bold tracking-tight">ArcPay Checkout</span>
        </div>
        <div className="flex items-center gap-3">
          {isConnected && address && (
            <span className="text-xs font-mono text-muted-foreground bg-muted px-2 py-1 rounded">
              {truncateAddress(address)}
            </span>
          )}
          <div className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            Arc Network
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 md:p-8">
        <div className="w-full max-w-4xl grid gap-8 md:grid-cols-5 items-start">

          {/* ── Invoice summary ─────────────────────────────────────────────── */}
          <div className="md:col-span-3 space-y-6">
            <div>
              <InvoiceStatusBadge status={invoice.status} />
              <h1 className="text-4xl font-bold tracking-tight mt-4 mb-2">{invoice.title}</h1>
              <p className="text-xl text-muted-foreground font-mono">Invoice #{invoice.invoiceNumber}</p>
            </div>

            <Card className="shadow-sm">
              <CardContent className="p-0">
                <div className="bg-muted/50 p-6 border-b flex justify-between items-end">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Amount Due</p>
                    <div className="text-4xl font-mono font-bold flex items-center gap-3">
                      {invoice.privacyEnabled ? (
                        <>
                          <Shield className="h-6 w-6 text-muted-foreground" />
                          <span className="text-muted-foreground italic text-2xl">Hidden</span>
                        </>
                      ) : (
                        formatCurrency(invoice.amount, invoice.currency)
                      )}
                    </div>
                  </div>
                  {invoice.privacyEnabled && (
                    <Badge variant="outline" className="bg-background">Private Transaction</Badge>
                  )}
                </div>

                <div className="p-6 grid sm:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Billed By</h4>
                    <p className="font-mono text-sm bg-muted/50 p-2 rounded border">{truncateAddress(invoice.fromAddress)}</p>
                  </div>
                  <div>
                    <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Billed To</h4>
                    <p className="font-mono text-sm bg-muted/50 p-2 rounded border">{truncateAddress(invoice.toAddress)}</p>
                  </div>
                  <div>
                    <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Issue Date</h4>
                    <p className="text-sm font-medium">{formatDate(invoice.createdAt)}</p>
                  </div>
                  <div>
                    <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Due Date</h4>
                    <p className="text-sm font-medium">{invoice.dueDate ? formatDate(invoice.dueDate) : "Upon receipt"}</p>
                  </div>
                </div>

                {invoice.description && (
                  <div className="p-6 border-t bg-background">
                    <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Description</h4>
                    <p className="text-sm">{invoice.description}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* ── Payment widget ──────────────────────────────────────────────── */}
          <div className="md:col-span-2">
            <Card className="sticky top-24 shadow-md border-primary/20 border-2">
              <CardHeader className="bg-primary/5 pb-4">
                <CardTitle className="text-lg">Payment Settlement</CardTitle>
                <CardDescription>
                  {isContractsDeployed ? "Live on-chain settlement" : "Contracts not yet deployed"}
                </CardDescription>
              </CardHeader>

              {/* ── Paid ── */}
              {invoice.status === "paid" ? (
                <CardContent className="pt-6 text-center space-y-4">
                  <div className="mx-auto w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                    <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
                  </div>
                  <h3 className="text-xl font-bold">Payment Complete</h3>
                  <p className="text-sm text-muted-foreground">
                    Settled on {invoice.paidAt ? formatDate(invoice.paidAt) : "—"}.
                  </p>
                  {invoice.txHash && (
                    <Button variant="outline" className="w-full gap-2" asChild>
                      <a href={`${explorerBase}${invoice.txHash}`} target="_blank" rel="noreferrer">
                        <ExternalLink className="h-4 w-4" />
                        View Transaction Receipt
                      </a>
                    </Button>
                  )}
                </CardContent>

              /* ── Cancelled ── */
              ) : invoice.status === "cancelled" ? (
                <CardContent className="pt-6 text-center">
                  <h3 className="text-xl font-bold text-muted-foreground">Invoice Cancelled</h3>
                  <p className="text-sm text-muted-foreground mt-2">This invoice is no longer valid.</p>
                </CardContent>

              /* ── Payable ── */
              ) : (
                <>
                  <CardContent className="pt-6 space-y-4">
                    {/* Contracts not deployed warning */}
                    {!isContractsDeployed && (
                      <div className="flex gap-2 rounded-md border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 p-3 text-xs text-amber-800 dark:text-amber-300">
                        <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                        <span>
                          Smart contracts not yet deployed. Run the Hardhat deploy script and set{" "}
                          <code className="font-mono">VITE_INVOICE_REGISTRY_ADDRESS</code> in{" "}
                          <code className="font-mono">.env.local</code>.
                        </span>
                      </div>
                    )}

                    {/* Network info */}
                    <div className="flex items-center justify-between text-xs text-muted-foreground border rounded-md p-3 bg-muted/30">
                      <span>Settlement network</span>
                      <span className="font-medium text-foreground flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-green-500 inline-block" />
                        {isArcChain ? "Arc Network — sub-second" : "Sepolia Testnet"}
                      </span>
                    </div>

                    {/* Wallet balance */}
                    {isConnected && (
                      <div className="bg-muted p-4 rounded-lg space-y-2 border">
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-muted-foreground">Your {currency} balance</span>
                          <span className="font-mono font-medium">
                            {isBalanceLoading ? (
                              <Loader2 className="h-3 w-3 animate-spin inline" />
                            ) : balance !== null ? (
                              formatCurrency(balance, currency)
                            ) : (
                              "—"
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-muted-foreground">Amount due</span>
                          <span className="font-mono font-medium">
                            {formatCurrency(invoice.amount, currency)}
                          </span>
                        </div>
                        {insufficientBalance && (
                          <p className="text-xs text-red-500 pt-1">
                            Insufficient balance. Get testnet {currency} from the Circle faucet.
                          </p>
                        )}
                      </div>
                    )}

                    {/* Step progress tracker */}
                    {step !== "idle" && step !== "error" && (
                      <div className="space-y-2 py-1">
                        {ALL_STEPS.map((s, i) => {
                          const isDone = i < stepIndex || step === "confirmed";
                          const isActive = s === step;
                          const isPending = !isDone && !isActive;
                          const txKey = s === "approved" ? "approve" : s === "funded" ? "fund" : s === "confirmed" ? "release" : null;
                          const txHash = txKey ? txHashes[txKey as keyof typeof txHashes] : undefined;
                          return (
                            <div
                              key={s}
                              className={`flex items-center gap-2 text-xs transition-colors ${
                                isActive ? "text-primary font-medium"
                                : isDone ? "text-muted-foreground"
                                : isPending ? "text-muted-foreground/40"
                                : ""
                              }`}
                            >
                              {isDone ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-green-500 flex-shrink-0" />
                              ) : isActive ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin flex-shrink-0" />
                              ) : (
                                <span className="h-3.5 w-3.5 rounded-full border border-current flex items-center justify-center text-[8px] flex-shrink-0">
                                  {i + 1}
                                </span>
                              )}
                              <span className="flex-1">{STEP_LABEL[s]}</span>
                              {isDone && txHash && (
                                <a
                                  href={`${explorerBase}${txHash}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-primary hover:underline ml-auto"
                                >
                                  Tx ↗
                                </a>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Error */}
                    {step === "error" && error && (
                      <div className="flex gap-2 rounded-md border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-800 p-3 text-xs text-red-700 dark:text-red-300">
                        <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                        <span>{error}</span>
                      </div>
                    )}
                  </CardContent>

                  <CardFooter className="flex-col gap-3 pt-2 pb-6 px-6">
                    {step === "confirmed" ? (
                      /* ── Success state ── */
                      <div className="w-full text-center space-y-3">
                        <div className="mx-auto w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                          <CheckCircle2 className="h-6 w-6 text-green-600" />
                        </div>
                        <p className="text-sm font-medium">Payment settled on-chain!</p>
                        {txHashes.release && (
                          <Button variant="outline" size="sm" className="gap-2" asChild>
                            <a href={`${explorerBase}${txHashes.release}`} target="_blank" rel="noreferrer">
                              <ExternalLink className="h-3.5 w-3.5" />
                              View Receipt
                            </a>
                          </Button>
                        )}
                      </div>
                    ) : !isConnected ? (
                      /* ── Not connected ── */
                      <Button className="w-full h-12 text-base gap-2" onClick={connect}>
                        <Wallet className="h-5 w-5" />
                        Connect Wallet to Pay
                      </Button>
                    ) : !isArcChain && isContractsDeployed ? (
                      /* ── Wrong chain ── */
                      <Button variant="outline" className="w-full h-12 text-base gap-2" onClick={switchToArc}>
                        <RefreshCw className="h-4 w-4" />
                        Switch to Arc Network
                      </Button>
                    ) : (
                      /* ── Pay button ── */
                      <Button
                        className="w-full h-12 text-base group"
                        onClick={handlePay}
                        disabled={isPaying || insufficientBalance || !isContractsDeployed}
                      >
                        {isPaying ? (
                          <>
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                            {STEP_BUTTON_LABEL[step] ?? "Processing..."}
                          </>
                        ) : step === "error" ? (
                          <>
                            <RefreshCw className="mr-2 h-5 w-5" />
                            Retry Payment
                          </>
                        ) : (
                          <>
                            Pay {formatCurrency(invoice.amount, currency)}
                            <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                          </>
                        )}
                      </Button>
                    )}

                    <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground w-full">
                      <Shield className="h-3 w-3" />
                      <span>Secured by Arc Network smart contracts</span>
                    </div>
                  </CardFooter>
                </>
              )}
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
