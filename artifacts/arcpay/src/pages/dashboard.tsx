import { useGetDashboardSummary, useGetDashboardActivity } from "@workspace/api-client-react";
import { formatCurrency, formatDateTime, truncateAddress } from "@/lib/utils";
import { Link } from "wouter";
import { Plus, ArrowDownLeft, Clock, AlertCircle, FileText, DollarSign, Wallet, RefreshCw, Loader2, TrendingUp } from "lucide-react";
import { useWallet } from "@/contexts/wallet-context";
import { useTokenBalance } from "@/hooks/use-token-balance";
import { useProtocolFees } from "@/hooks/use-protocol-fees";

const ArcBackground = () => (
  <svg style={{ position: "absolute", top: -80, right: -80, width: 700, height: 700, pointerEvents: "none", opacity: 0.03, zIndex: 0 }}
    viewBox="0 0 800 800" fill="none">
    <path d="M800 400C800 620.914 620.914 800 400 800C179.086 800 0 620.914 0 400C0 179.086 179.086 0 400 0"
      stroke="white" strokeWidth="2" strokeDasharray="4 12"/>
    <path d="M700 400C700 565.685 565.685 700 400 700C234.315 700 100 565.685 100 400"
      stroke="#00D4C8" strokeWidth="1" strokeOpacity="0.5"/>
    <path d="M600 400C600 510.457 510.457 600 400 600C289.543 600 200 510.457 200 400"
      stroke="white" strokeWidth="1"/>
  </svg>
);

const STAT_ICONS = {
  received: <ArrowDownLeft size={18} />,
  sent: <DollarSign size={18} />,
  pending: <Clock size={18} />,
  overdue: <AlertCircle size={18} />,
};

const ACTIVITY_COLORS: Record<string, string> = {
  created: "var(--arc-teal)",
  paid: "var(--arc-success)",
  overdue: "var(--arc-danger)",
  updated: "var(--arc-muted)",
  cancelled: "var(--arc-muted-2)",
};

const ACTIVITY_LABELS: Record<string, string> = {
  created: "Invoice Created",
  paid: "Payment Received",
  overdue: "Invoice Overdue",
  updated: "Invoice Updated",
  cancelled: "Invoice Cancelled",
};

export default function Dashboard() {
  const { data: summary, isLoading: isSummaryLoading } = useGetDashboardSummary();
  const { data: activity, isLoading: isActivityLoading } = useGetDashboardActivity();
  const { address, isConnected, connect } = useWallet();
  const { formatted: usdcBalance, isLoading: usdcLoading, refetch: refetchUsdc } =
    useTokenBalance(address as `0x${string}` | null, "USDC");
  const { formatted: eurcBalance, isLoading: eurcLoading, refetch: refetchEurc } =
    useTokenBalance(address as `0x${string}` | null, "EURC");
  const { totalUsdc: feeUsdc, totalEurc: feeEurc, eventCount, isLoading: feesLoading, refetch: refetchFees } =
    useProtocolFees();

  const stats = summary ? [
    { label: "Total Received", value: formatCurrency(summary.totalReceived, "USDC"), sub: `${summary.countReceived} invoices settled`, icon: STAT_ICONS.received, trend: "up" },
    { label: "Total Sent", value: formatCurrency(summary.totalSent, "USDC"), sub: `${summary.countSent} invoices paid`, icon: STAT_ICONS.sent, trend: "up" },
    { label: "Pending", value: formatCurrency(summary.totalPending, "USDC"), sub: `${summary.countPending} awaiting payment`, icon: STAT_ICONS.pending, trend: "neutral" },
    { label: "Overdue", value: formatCurrency(summary.totalOverdue, "USDC"), sub: `${summary.countOverdue} overdue`, icon: STAT_ICONS.overdue, trend: "down" },
  ] : [];

  return (
    <div style={{ position: "relative", overflow: "hidden" }}>
      <ArcBackground />

      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", gap: 32 }}>

        {/* Page header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 11, letterSpacing: "0.15em", fontWeight: 700 }}>
              {"{OVERVIEW}"}
            </div>
            <h1 style={{ fontSize: 34, fontWeight: 600, color: "var(--arc-white)", margin: 0, letterSpacing: "-0.02em" }}>Dashboard</h1>
            <p style={{ color: "var(--arc-muted)", fontSize: 14, margin: 0 }}>Monitor your Arc Network invoice activity.</p>
          </div>
          <Link
            href="/invoices/new"
            data-testid="button-create-invoice"
            style={{
              background: "var(--arc-teal)", color: "var(--arc-navy)",
              border: "none", padding: "11px 22px", borderRadius: 8,
              fontSize: 14, fontWeight: 600, cursor: "pointer",
              display: "flex", alignItems: "center", gap: 8,
              boxShadow: "0 0 24px rgba(0,212,200,0.2)",
              textDecoration: "none", fontFamily: "'Space Grotesk', system-ui, sans-serif",
            }}>
            <Plus size={16} strokeWidth={2.5} />
            Create Invoice
          </Link>
        </div>

        {/* Stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
          {isSummaryLoading || !summary ? (
            [1,2,3,4].map(i => (
              <div key={i} style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 12, padding: 24, height: 108 }}>
                <div style={{ background: "var(--arc-navy-3)", borderRadius: 6, height: 12, width: "60%", marginBottom: 12 }} />
                <div style={{ background: "var(--arc-navy-3)", borderRadius: 6, height: 28, width: "80%" }} />
              </div>
            ))
          ) : stats.map((stat, i) => (
            <div key={i} style={{
              background: "var(--arc-card)", border: "1px solid var(--arc-border)",
              borderRadius: 12, padding: 24,
              display: "flex", flexDirection: "column", gap: 14,
              transition: "background 0.2s, border-color 0.2s", cursor: "default",
            }}
            onMouseEnter={e => { e.currentTarget.style.background = "var(--arc-card-hover)"; e.currentTarget.style.borderColor = "var(--arc-teal-dim)"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "var(--arc-card)"; e.currentTarget.style.borderColor = "var(--arc-border)"; }}
            >
              <div style={{
                color: "var(--arc-teal)", background: "var(--arc-teal-dim)",
                width: 36, height: 36, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                {stat.icon}
              </div>
              <div>
                <div style={{ color: "var(--arc-muted)", fontSize: 12, fontWeight: 500, marginBottom: 4 }}>{stat.label}</div>
                <div style={{
                  color: stat.trend === "down" ? "var(--arc-danger)" : "var(--arc-white)",
                  fontSize: 22, fontWeight: 700, letterSpacing: "-0.02em", fontFamily: "'Space Mono', monospace",
                }}>{stat.value}</div>
                <div style={{ color: "var(--arc-muted-2)", fontSize: 11, marginTop: 2 }}>{stat.sub}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Two-column: activity + sidebar */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 24, alignItems: "start" }}>

          {/* Activity feed */}
          <div style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 12 }}>
            <div style={{ padding: "20px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--arc-border)" }}>
              <h2 style={{ color: "var(--arc-white)", fontSize: 16, fontWeight: 600, margin: 0 }}>Recent Activity</h2>
              <Link href="/invoices" style={{ color: "var(--arc-teal)", fontSize: 12, fontWeight: 500, textDecoration: "none" }}>View All</Link>
            </div>

            {isActivityLoading || !activity ? (
              <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 20 }}>
                {[1,2,3].map(i => (
                  <div key={i} style={{ display: "flex", gap: 16, alignItems: "center" }}>
                    <div style={{ width: 40, height: 40, borderRadius: "50%", background: "var(--arc-navy-3)", flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ background: "var(--arc-navy-3)", borderRadius: 4, height: 12, width: "50%", marginBottom: 8 }} />
                      <div style={{ background: "var(--arc-navy-3)", borderRadius: 4, height: 10, width: "70%" }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : activity.length === 0 ? (
              <div style={{ padding: "48px 24px", textAlign: "center", color: "var(--arc-muted)" }}>
                <FileText size={32} style={{ margin: "0 auto 12px", opacity: 0.4 }} />
                <p style={{ margin: 0 }}>No recent activity.</p>
              </div>
            ) : (
              <div>
                {activity.map((event) => {
                  const color = ACTIVITY_COLORS[event.type] ?? "var(--arc-muted)";
                  const label = ACTIVITY_LABELS[event.type] ?? event.type;
                  return (
                    <div key={event.id} style={{
                      display: "grid", gridTemplateColumns: "1fr auto",
                      alignItems: "center", padding: "16px 24px",
                      borderBottom: "1px solid var(--arc-border)", gap: 12,
                    }}>
                      <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: 18,
                          background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          color: color, flexShrink: 0,
                        }}>
                          {event.type === "paid" ? <ArrowDownLeft size={16} /> :
                           event.type === "overdue" ? <AlertCircle size={16} /> :
                           <FileText size={16} />}
                        </div>
                        <div>
                          <div style={{ color: "var(--arc-white)", fontSize: 13, fontWeight: 500, marginBottom: 3 }}>
                            {label} —{" "}
                            <Link href={`/invoices/${event.invoiceId}`} style={{ color: "var(--arc-teal)", textDecoration: "none" }}>
                              {event.invoiceNumber}
                            </Link>
                          </div>
                          <div style={{ fontSize: 12, color: "var(--arc-muted-2)", fontFamily: "'Space Mono', monospace" }}>
                            {event.title} · {formatCurrency(event.amount, event.currency)}
                            {event.txHash && (
                              <> · <a href={`https://testnet.arcscan.app/tx/${event.txHash}`} target="_blank" rel="noreferrer"
                                style={{ color: "var(--arc-teal)", textDecoration: "none" }}>
                                {event.txHash.slice(0, 6)}…{event.txHash.slice(-4)} ↗
                              </a></>
                            )}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                        <div style={{
                          color, fontSize: 10, fontWeight: 700, letterSpacing: "0.06em",
                          background: `color-mix(in srgb, ${color} 12%, transparent)`,
                          border: `1px solid color-mix(in srgb, ${color} 25%, transparent)`,
                          padding: "3px 8px", borderRadius: 99, textTransform: "uppercase",
                        }}>
                          {event.type}
                        </div>
                        <span style={{ color: "var(--arc-muted-2)", fontSize: 11 }}>{formatDateTime(event.timestamp)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right sidebar */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

            {/* Network status */}
            <div style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 12, padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 10, letterSpacing: "0.1em", fontWeight: 700 }}>{"{NETWORK}"}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ position: "relative", width: 8, height: 8 }}>
                    <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "var(--arc-teal)", opacity: 0.3, animation: "arc-pulse 2s ease-out infinite" }} />
                    <div style={{ position: "absolute", inset: 1, borderRadius: "50%", background: "var(--arc-teal)" }} />
                  </div>
                  <span style={{ color: "var(--arc-teal)", fontSize: 11, fontWeight: 600 }}>Live</span>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {[
                  ["Network", "Arc Testnet"],
                  ["Chain ID", "5042002"],
                  ["Avg Confirm", "0.54s"],
                  ["Explorer", "arcscan.app"],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "var(--arc-muted)", fontSize: 12 }}>{k}</span>
                    <span style={{ color: "var(--arc-white)", fontSize: 12, fontWeight: 500, fontFamily: "'Space Mono', monospace" }}>{v}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Wallet balances */}
            <div style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 12, padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 10, letterSpacing: "0.1em", fontWeight: 700 }}>{"{WALLET}"}</div>
                {isConnected && (
                  <button onClick={() => { refetchUsdc(); refetchEurc(); }} title="Refresh balances"
                    style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--arc-muted-2)", padding: 2 }}>
                    <RefreshCw size={12} />
                  </button>
                )}
              </div>
              {!isConnected ? (
                <div style={{ textAlign: "center", padding: "8px 0" }}>
                  <p style={{ color: "var(--arc-muted)", fontSize: 12, margin: "0 0 10px" }}>Connect wallet to view balances.</p>
                  <button onClick={connect} style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "var(--arc-teal-dim)", border: "1px solid rgba(0,212,200,0.2)", color: "var(--arc-teal)", padding: "8px 14px", borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
                    <Wallet size={13} /> Connect Wallet
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {[
                    { label: "USDC", bal: usdcBalance, loading: usdcLoading },
                    { label: "EURC", bal: eurcBalance, loading: eurcLoading },
                  ].map(({ label, bal, loading }) => (
                    <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)", borderRadius: 8, padding: "10px 14px" }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: "var(--arc-muted)", fontFamily: "'Space Mono', monospace" }}>{label}</span>
                      <span style={{ fontSize: 13, fontWeight: 700, color: "var(--arc-white)", fontFamily: "'Space Mono', monospace" }}>
                        {loading ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite", color: "var(--arc-muted)" }} /> : bal !== null ? formatCurrency(bal, label as "USDC" | "EURC") : "—"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Revenue Tracker */}
            <div style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 12, padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 10, letterSpacing: "0.1em", fontWeight: 700 }}>{"{PROTOCOL REVENUE}"}</div>
                <button onClick={refetchFees} title="Refresh" style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--arc-muted-2)", padding: 2 }}>
                  <RefreshCw size={12} />
                </button>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <div style={{ color: "var(--arc-teal)", background: "var(--arc-teal-dim)", width: 30, height: 30, borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <TrendingUp size={15} />
                </div>
                <div>
                  <div style={{ fontSize: 10, color: "var(--arc-muted)", marginBottom: 1 }}>Fees earned on-chain</div>
                  <div style={{ fontSize: 11, color: "var(--arc-muted-2)", fontFamily: "'Space Mono', monospace" }}>{feesLoading ? "…" : `${eventCount} settlement${eventCount !== 1 ? "s" : ""}`}</div>
                </div>
              </div>
              {feesLoading ? (
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--arc-muted-2)", fontSize: 12 }}>
                  <Loader2 size={12} style={{ animation: "spin 1s linear infinite", color: "var(--arc-teal)" }} /> Loading…
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {[
                    { label: "USDC", amount: feeUsdc, symbol: "$" },
                    { label: "EURC", amount: feeEurc, symbol: "€" },
                  ].map(({ label, amount, symbol }) => (
                    <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)", borderRadius: 8, padding: "8px 12px" }}>
                      <span style={{ fontSize: 11, fontWeight: 600, color: "var(--arc-muted)", fontFamily: "'Space Mono', monospace" }}>{label}</span>
                      <span style={{ fontSize: 13, fontWeight: 700, color: amount > 0 ? "var(--arc-teal)" : "var(--arc-muted-2)", fontFamily: "'Space Mono', monospace" }}>
                        {symbol}{amount.toFixed(4)}
                      </span>
                    </div>
                  ))}
                  <Link href="/analytics" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 5, color: "var(--arc-teal)", fontSize: 11, textDecoration: "none", marginTop: 2, fontWeight: 500 }}>
                    View full analytics →
                  </Link>
                </div>
              )}
            </div>

            {/* Quick actions */}
            <div style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 12, padding: 20 }}>
              <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 10, letterSpacing: "0.1em", fontWeight: 700, marginBottom: 12 }}>{"{ACTIONS}"}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {[
                  { label: "Create Invoice", href: "/invoices/new" },
                  { label: "View All Invoices", href: "/invoices" },
                  { label: "Smart Contracts", href: "/contracts" },
                ].map(({ label, href }) => (
                  <Link key={href} href={href} style={{
                    background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)",
                    borderRadius: 8, padding: "11px 16px",
                    color: "var(--arc-white)", fontSize: 13, fontWeight: 500,
                    textDecoration: "none", display: "block", transition: "all 0.15s",
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = "var(--arc-card-hover)"; e.currentTarget.style.borderColor = "var(--arc-muted-2)"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "var(--arc-navy-2)"; e.currentTarget.style.borderColor = "var(--arc-border)"; }}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>

      <style>{`@keyframes arc-pulse { 0%{transform:scale(1);opacity:.8} 50%{transform:scale(2.2);opacity:0} 100%{transform:scale(1);opacity:0} }`}</style>
    </div>
  );
}
