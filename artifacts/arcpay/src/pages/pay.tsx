import { useGetInvoice, usePayInvoice, getGetInvoiceQueryKey } from "@workspace/api-client-react";
import { useRoute } from "wouter";
import { formatCurrency, formatDate, truncateAddress } from "@/lib/utils";
import {
  Loader2, Shield, CheckCircle2, ArrowRight,
  AlertTriangle, Wallet, ExternalLink, RefreshCw, Lock, Globe2,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useWallet } from "@/contexts/wallet-context";
import { useOnChainPay, type PayStep } from "@/hooks/use-on-chain-pay";
import { useTokenBalance } from "@/hooks/use-token-balance";
import { contractsDeployed, getDeployedChainName, getExplorerUrl } from "@/lib/onchain";
import { CctpPayModal } from "@/components/cctp-pay-modal";
import { useState } from "react";

const ALL_STEPS: PayStep[] = ["approving","approved","funding","funded","releasing","minting","confirmed"];

const STEP_LABEL: Record<PayStep, string> = {
  idle: "",
  approving: "Approve token spending",
  approved: "Token approved",
  funding: "Lock funds in escrow",
  funded: "Escrow funded",
  releasing: "Release to payee",
  minting: "Mint receipt NFT",
  confirmed: "Payment confirmed",
  error: "",
};

const STEP_TX_KEY: Partial<Record<PayStep, keyof ReturnType<typeof useOnChainPay>["txHashes"]>> = {
  approved: "approve", funded: "fund", confirmed: "release", minting: "mint",
};

export default function PayPage() {
  const [, params] = useRoute("/pay/:id");
  const id = params?.id ? parseInt(params.id, 10) : 0;
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { address, isConnected, isCorrectChain, connect, switchToDeployedChain } = useWallet();
  const { step, txHashes, error, pay, reset, isDeployed } = useOnChainPay();
  const [showCctp, setShowCctp] = useState(false);

  const { data: invoice, isLoading } = useGetInvoice(id, {
    query: { enabled: !!id, queryKey: getGetInvoiceQueryKey(id) },
  });

  const currency = (invoice?.currency ?? "USDC") as "USDC" | "EURC";
  const { formatted: balance, isLoading: isBalanceLoading, refetch: refetchBalance } =
    useTokenBalance(address as `0x${string}` | null, currency);

  const payInvoice = usePayInvoice();
  const isPaying = ["approving","approved","funding","funded","releasing","minting"].includes(step);
  const isContractsDeployed = contractsDeployed();
  const explorerBase = `${getExplorerUrl()}/tx/`;
  const stepIndex = ALL_STEPS.indexOf(step);

  const handlePay = async () => {
    if (!invoice || !address) return;
    if (step === "error") { reset(); return; }
    const dueDate = invoice.dueDate ? Math.floor(new Date(invoice.dueDate).getTime() / 1000) : 0;
    await pay({
      invoiceId: invoice.id,
      payee: invoice.fromAddress as `0x${string}`,
      amount: invoice.amount,
      currency,
      dueDate,
      onSuccess: (txHash) => {
        payInvoice.mutate(
          { id, data: { fromAddress: address, txHash, sourceChain: "arc" } },
          {
            onSuccess: (data) => {
              queryClient.setQueryData(getGetInvoiceQueryKey(id), data);
              refetchBalance();
              toast({ title: "Payment settled on-chain", description: "Transaction confirmed. Invoice marked as paid." });
            },
          }
        );
      },
    });
  };

  const insufficientBalance = balance !== null && parseFloat(balance) < parseFloat(invoice?.amount ?? "0");

  // Protocol fee: 0.30% (30 bps) — matches on-chain PaymentEscrow.feeBps
  const FEE_BPS = 30;
  const feeAmount = invoice ? (parseFloat(invoice.amount) * FEE_BPS / 10_000) : 0;
  const payeeReceives = invoice ? (parseFloat(invoice.amount) - feeAmount) : 0;
  const feeFormatted = feeAmount.toFixed(2);
  const payeeFormatted = payeeReceives.toFixed(2);

  // Loading
  if (isLoading) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--arc-navy)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Loader2 style={{ color: "var(--arc-teal)", animation: "spin 1s linear infinite" }} size={32} />
      </div>
    );
  }

  // Not found
  if (!invoice) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--arc-navy)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
        <div style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 16, padding: 48, textAlign: "center", maxWidth: 400 }}>
          <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 11, letterSpacing: "0.15em", marginBottom: 16 }}>{"{NOT FOUND}"}</div>
          <h2 style={{ color: "var(--arc-white)", fontSize: 20, fontWeight: 600, margin: "0 0 8px" }}>Invoice Not Found</h2>
          <p style={{ color: "var(--arc-muted)", margin: 0, fontSize: 14 }}>This invoice does not exist or has been removed.</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--arc-navy)", color: "var(--arc-white)", fontFamily: "'Space Grotesk', system-ui, sans-serif", display: "flex", flexDirection: "column", position: "relative", overflow: "hidden" }}>

      {/* Background decorative arcs */}
      <div style={{ position: "absolute", top: 0, right: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 0, overflow: "hidden" }}>
        <svg style={{ position: "absolute", top: "-20%", right: "-10%", width: "75%", height: "75%", opacity: 0.03 }} viewBox="0 0 1000 1000" fill="none">
          <path d="M1000 500C1000 223.858 776.142 0 500 0C223.858 0 0 223.858 0 500" stroke="white" strokeWidth="2" strokeDasharray="10 10"/>
          <path d="M900 500C900 279.086 720.914 100 500 100C279.086 100 100 279.086 100 500" stroke="white" strokeWidth="1"/>
          <path d="M800 500C800 334.315 665.685 200 500 200C334.315 200 200 334.315 200 500" stroke="white" strokeWidth="1.5" strokeDasharray="5 5"/>
        </svg>
        <div style={{ position: "absolute", top: 0, right: 0, width: 600, height: 600, borderRadius: "50%", filter: "blur(120px)", background: "radial-gradient(circle, rgba(0,212,200,0.06) 0%, transparent 70%)" }} />
      </div>

      <div style={{ position: "relative", zIndex: 10, maxWidth: 1100, width: "100%", margin: "0 auto", padding: "0 24px", display: "flex", flexDirection: "column", minHeight: "100vh" }}>

        {/* Header */}
        <header style={{ height: 72, display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--arc-border)", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: "var(--arc-card)", border: "1px solid var(--arc-border)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="20" height="20" viewBox="0 0 28 28" fill="none">
                <path d="M14 2L26 8.5V19.5L14 26L2 19.5V8.5L14 2Z" stroke="var(--arc-teal)" strokeWidth="1.5" fill="none"/>
                <circle cx="14" cy="14" r="2.5" fill="var(--arc-teal)"/>
              </svg>
            </div>
            <span style={{ fontWeight: 700, fontSize: 16, letterSpacing: "-0.02em" }}>ArcPay</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {isConnected && address && (
              <div style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--arc-card)", border: "1px solid var(--arc-border)", padding: "6px 12px", borderRadius: 8 }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--arc-teal)", boxShadow: "0 0 5px var(--arc-teal)" }} />
                <span style={{ fontSize: 11, fontFamily: "'Space Mono', monospace", color: "var(--arc-muted)" }}>{truncateAddress(address)}</span>
              </div>
            )}
            <div style={{ fontSize: 11, fontFamily: "'Space Mono', monospace", color: "var(--arc-muted)", background: "var(--arc-card)", border: "1px solid var(--arc-border)", padding: "6px 12px", borderRadius: 99 }}>
              Powered by Arc Network
            </div>
          </div>
        </header>

        {/* Main content */}
        <main style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr minmax(340px, 420px)", gap: 32, padding: "48px 0", alignItems: "start" }}>

          {/* Left — Invoice details */}
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            <div style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 16, padding: 36, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)" }}>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
                <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 12, letterSpacing: "0.15em", fontWeight: 700 }}>
                  {`{INVOICE #${invoice.invoiceNumber}}`}
                </div>
                {invoice.status === "paid" ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 12px", borderRadius: 99, background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.2)" }}>
                    <CheckCircle2 size={12} style={{ color: "#22C55E" }} />
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#22C55E", letterSpacing: "0.06em", textTransform: "uppercase" }}>PAID</span>
                  </div>
                ) : (
                  <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 12px", borderRadius: 99, background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.2)" }}>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#F59E0B", animation: "arc-pulse 2s ease-out infinite" }} />
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#F59E0B", letterSpacing: "0.06em", textTransform: "uppercase", fontFamily: "'Space Mono', monospace" }}>AWAITING PAYMENT</span>
                  </div>
                )}
              </div>

              <div style={{ marginBottom: 32 }}>
                <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--arc-muted)", marginBottom: 8 }}>Amount Due</div>
                {invoice.privacyEnabled ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 36, fontWeight: 700 }}>
                    <Shield size={24} style={{ color: "var(--arc-muted)" }} />
                    <span style={{ color: "var(--arc-muted)", fontSize: 22, fontStyle: "italic" }}>Hidden</span>
                  </div>
                ) : (
                  <div style={{ fontSize: 46, fontWeight: 700, letterSpacing: "-0.03em", fontFamily: "'Space Mono', monospace" }}>
                    {invoice.amount.replace(/\.00$/, "")}{" "}
                    <span style={{ color: "var(--arc-teal)", fontSize: 32 }}>{currency}</span>
                  </div>
                )}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 28 }}>
                <div>
                  <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--arc-muted)", marginBottom: 6 }}>From</div>
                  <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 3 }}>{truncateAddress(invoice.fromAddress)}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--arc-muted)", marginBottom: 6 }}>To (Recipient)</div>
                  <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 3 }}>{truncateAddress(invoice.toAddress)}</div>
                </div>
              </div>

              <div style={{ borderTop: "1px solid var(--arc-border)", paddingTop: 24, display: "flex", flexDirection: "column", gap: 12 }}>
                <h1 style={{ color: "var(--arc-white)", fontSize: 20, fontWeight: 600, margin: 0 }}>{invoice.title}</h1>
                {invoice.description && <p style={{ color: "var(--arc-muted)", fontSize: 14, margin: 0 }}>{invoice.description}</p>}
                <div style={{ display: "flex", gap: 24, marginTop: 4 }}>
                  <div>
                    <div style={{ fontSize: 11, color: "var(--arc-muted-2)", marginBottom: 2 }}>Created</div>
                    <div style={{ fontSize: 13, fontFamily: "'Space Mono', monospace" }}>{formatDate(invoice.createdAt)}</div>
                  </div>
                  {invoice.dueDate && (
                    <div>
                      <div style={{ fontSize: 11, color: "var(--arc-muted-2)", marginBottom: 2 }}>Due</div>
                      <div style={{ fontSize: 13, fontFamily: "'Space Mono', monospace" }}>{formatDate(invoice.dueDate)}</div>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>

          {/* Right — Payment widget */}
          <div style={{ position: "sticky", top: 24 }}>
            <div style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 16, padding: 28 }}>

              <h2 style={{ fontSize: 22, fontWeight: 700, margin: "0 0 6px", letterSpacing: "-0.02em" }}>Complete Payment</h2>
              <p style={{ color: "var(--arc-muted)", fontSize: 13, margin: "0 0 24px" }}>
                {isContractsDeployed ? "Live on-chain settlement via Arc Network escrow" : "Contracts not yet deployed"}
              </p>

              {/* Already paid */}
              {invoice.status === "paid" ? (
                <div style={{ textAlign: "center", padding: "16px 0" }}>
                  <div style={{ width: 56, height: 56, borderRadius: "50%", background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.2)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                    <CheckCircle2 size={28} style={{ color: "#22C55E" }} />
                  </div>
                  <h3 style={{ color: "var(--arc-white)", fontSize: 18, fontWeight: 700, margin: "0 0 6px" }}>Payment Complete</h3>
                  <p style={{ color: "var(--arc-muted)", fontSize: 13, margin: "0 0 20px" }}>
                    Settled on {invoice.paidAt ? formatDate(invoice.paidAt) : "—"}.
                  </p>
                  {invoice.txHash && (
                    <a href={`${explorerBase}${invoice.txHash}`} target="_blank" rel="noreferrer" style={{
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                      color: "var(--arc-teal)", fontSize: 13, textDecoration: "none",
                      border: "1px solid var(--arc-teal-dim)", borderRadius: 8, padding: "10px 16px",
                      background: "var(--arc-teal-glow)",
                    }}>
                      <ExternalLink size={14} /> View Transaction Receipt
                    </a>
                  )}
                </div>

              ) : invoice.status === "cancelled" ? (
                <div style={{ textAlign: "center", padding: "24px 0" }}>
                  <h3 style={{ color: "var(--arc-muted)", fontSize: 18, fontWeight: 600, margin: "0 0 6px" }}>Invoice Cancelled</h3>
                  <p style={{ color: "var(--arc-muted-2)", fontSize: 13, margin: 0 }}>This invoice is no longer valid.</p>
                </div>

              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

                  {/* Contracts not deployed warning */}
                  {!isContractsDeployed && (
                    <div style={{ display: "flex", gap: 10, borderRadius: 10, border: "1px solid rgba(245,158,11,0.25)", background: "rgba(245,158,11,0.08)", padding: 14, fontSize: 12, color: "#FBBF24" }}>
                      <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                      <span>Contracts not deployed. Set <code>VITE_INVOICE_REGISTRY_ADDRESS</code> in <code>.env.local</code>.</span>
                    </div>
                  )}

                  {/* Network */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)", borderRadius: 8, padding: "10px 14px", fontSize: 12 }}>
                    <span style={{ color: "var(--arc-muted)" }}>Settlement network</span>
                    <span style={{ color: "var(--arc-white)", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--arc-teal)", boxShadow: "0 0 4px var(--arc-teal)", display: "inline-block" }} />
                      {getDeployedChainName()}
                    </span>
                  </div>

                  {/* Fee + Balance breakdown */}
                  <div style={{ background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)", borderRadius: 10, padding: 14, display: "flex", flexDirection: "column", gap: 8 }}>
                    {(() => {
                      const amt = parseFloat(invoice.amount ?? "0");
                      const fee = amt * 0.003; // 30 bps = 0.30%
                      const payeeGets = amt - fee;
                      return (
                        <>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                            <span style={{ color: "var(--arc-muted)" }}>Invoice amount</span>
                            <span style={{ fontFamily: "'Space Mono', monospace", fontWeight: 500, color: "var(--arc-white)" }}>{formatCurrency(invoice.amount, currency)}</span>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                            <span style={{ color: "var(--arc-muted)" }}>Protocol fee <span style={{ color: "var(--arc-muted-2)", fontSize: 10 }}>(0.30%)</span></span>
                            <span style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-muted)" }}>−{formatCurrency(fee.toFixed(6), currency)}</span>
                          </div>
                          <div style={{ borderTop: "1px solid var(--arc-border)", paddingTop: 8, display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                            <span style={{ color: "var(--arc-muted)" }}>Payee receives</span>
                            <span style={{ fontFamily: "'Space Mono', monospace", fontWeight: 700, color: "var(--arc-teal)" }}>{formatCurrency(payeeGets.toFixed(6), currency)}</span>
                          </div>
                        </>
                      );
                    })()}
                    {isConnected && (
                      <div style={{ borderTop: "1px solid var(--arc-border)", paddingTop: 8, display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                        <span style={{ color: "var(--arc-muted)" }}>Your {currency} balance</span>
                        <span style={{ fontFamily: "'Space Mono', monospace", fontWeight: 500, color: insufficientBalance ? "var(--arc-danger)" : "var(--arc-white)" }}>
                          {isBalanceLoading ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> : balance !== null ? formatCurrency(balance, currency) : "—"}
                        </span>
                      </div>
                    )}
                    {insufficientBalance && (
                      <p style={{ fontSize: 11, color: "var(--arc-danger)", margin: "4px 0 0" }}>
                        Insufficient balance. Get testnet {currency} from the Circle faucet.
                      </p>
                    )}
                  </div>

                  {/* Step progress */}
                  {step !== "idle" && step !== "error" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {ALL_STEPS.map((s, i) => {
                        const isDone = i < stepIndex || step === "confirmed";
                        const isActive = s === step;
                        const isPending = !isDone && !isActive;
                        const txKey = STEP_TX_KEY[s];
                        const txHash = txKey ? txHashes[txKey] : undefined;
                        return (
                          <div key={s} style={{
                            display: "flex", alignItems: "center", gap: 10, fontSize: 12,
                            color: isActive ? "var(--arc-teal)" : isDone ? "var(--arc-muted)" : "rgba(122,155,190,0.35)",
                            fontWeight: isActive ? 600 : 400,
                          }}>
                            {isDone ? <CheckCircle2 size={13} style={{ color: "var(--arc-success)", flexShrink: 0 }} /> :
                             isActive ? <Loader2 size={13} style={{ animation: "spin 1s linear infinite", flexShrink: 0, color: "var(--arc-teal)" }} /> :
                             <span style={{ width: 13, height: 13, borderRadius: "50%", border: "1px solid currentColor", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 8, flexShrink: 0 }}>{i+1}</span>}
                            <span style={{ flex: 1 }}>{STEP_LABEL[s]}</span>
                            {isDone && txHash && (
                              <a href={`${explorerBase}${txHash}`} target="_blank" rel="noreferrer" style={{ color: "var(--arc-teal)", textDecoration: "none", fontSize: 11 }}>Tx ↗</a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Error */}
                  {step === "error" && error && (
                    <div style={{ display: "flex", gap: 10, borderRadius: 10, border: "1px solid rgba(239,68,68,0.25)", background: "rgba(239,68,68,0.08)", padding: 14, fontSize: 12, color: "var(--arc-danger)" }}>
                      <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* CTA button */}
                  <div style={{ marginTop: 4 }}>
                    {step === "confirmed" ? (
                      <div style={{ textAlign: "center" }}>
                        <div style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.2)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
                          <CheckCircle2 size={22} style={{ color: "#22C55E" }} />
                        </div>
                        <p style={{ fontWeight: 600, fontSize: 14, margin: "0 0 6px" }}>Payment settled on-chain!</p>
                        {txHashes.mint && <p style={{ color: "var(--arc-muted)", fontSize: 12, margin: "0 0 12px" }}>Receipt NFT minted to payee.</p>}
                        {txHashes.release && (
                          <a href={`${explorerBase}${txHashes.release}`} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--arc-teal)", fontSize: 13, textDecoration: "none", border: "1px solid var(--arc-teal-dim)", borderRadius: 8, padding: "9px 16px", background: "var(--arc-teal-glow)" }}>
                            <ExternalLink size={13} /> View Receipt
                          </a>
                        )}
                      </div>
                    ) : !isConnected ? (
                      <button onClick={connect} style={{ width: "100%", padding: "14px", borderRadius: 10, border: "none", cursor: "pointer", background: "var(--arc-teal)", color: "var(--arc-navy)", fontWeight: 700, fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontFamily: "'Space Grotesk', system-ui, sans-serif", boxShadow: "0 4px 16px rgba(0,212,200,0.25)" }}>
                        <Wallet size={18} /> Connect Wallet to Pay
                      </button>
                    ) : !isCorrectChain && isContractsDeployed ? (
                      <button onClick={switchToDeployedChain} style={{ width: "100%", padding: "14px", borderRadius: 10, border: "1px solid var(--arc-border)", cursor: "pointer", background: "transparent", color: "var(--arc-white)", fontWeight: 600, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
                        <RefreshCw size={16} /> Switch to {getDeployedChainName()}
                      </button>
                    ) : (
                      <button
                        onClick={handlePay}
                        disabled={isPaying || insufficientBalance || !isContractsDeployed}
                        style={{
                          width: "100%", padding: "14px", borderRadius: 10, border: "none", cursor: isPaying || insufficientBalance || !isContractsDeployed ? "not-allowed" : "pointer",
                          background: isPaying || insufficientBalance || !isContractsDeployed ? "rgba(0,212,200,0.3)" : "var(--arc-teal)",
                          color: "var(--arc-navy)", fontWeight: 700, fontSize: 15,
                          display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                          fontFamily: "'Space Grotesk', system-ui, sans-serif",
                          boxShadow: isPaying || insufficientBalance ? "none" : "0 4px 16px rgba(0,212,200,0.25)",
                          transition: "all 0.2s",
                          opacity: insufficientBalance ? 0.6 : 1,
                        }}>
                        {isPaying ? (
                          <><Loader2 size={18} style={{ animation: "spin 1s linear infinite" }} /> Processing...</>
                        ) : step === "error" ? (
                          <><RefreshCw size={18} /> Retry Payment</>
                        ) : (
                          <>Pay {!invoice.privacyEnabled && formatCurrency(invoice.amount, currency)} <ArrowRight size={18} /></>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Cross-chain option */}
                  {step === "idle" && (
                    <div style={{ textAlign: "center" }}>
                      <button
                        onClick={() => setShowCctp(true)}
                        style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--arc-muted)", fontSize: 12, display: "inline-flex", alignItems: "center", gap: 5, fontFamily: "'Space Grotesk', system-ui, sans-serif", padding: "4px 0" }}
                      >
                        <Globe2 size={13} /> Paying from Ethereum, Base, or another chain?
                      </button>
                    </div>
                  )}

                  {/* Shield note */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, color: "var(--arc-muted-2)", fontSize: 11 }}>
                    <Shield size={12} />
                    <span>Secured by Arc Network escrow smart contracts</span>
                  </div>

                </div>
              )}
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer style={{ borderTop: "1px solid var(--arc-border)", padding: "16px 0", textAlign: "center" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontFamily: "'Space Mono', monospace", color: "var(--arc-muted-2)" }}>
            <Lock size={11} />
            <span>ArcPay escrow contract · 0xAc6F…e7e2 · Arc Testnet</span>
          </div>
        </footer>
      </div>

      {showCctp && invoice && (
        <CctpPayModal
          invoiceId={id}
          amount={invoice.amount}
          currency={currency}
          onClose={() => setShowCctp(false)}
        />
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }
        @keyframes arc-pulse { 0%{transform:scale(1);opacity:.8} 50%{transform:scale(2.2);opacity:0} 100%{transform:scale(1);opacity:0} }
      `}</style>
    </div>
  );
}
