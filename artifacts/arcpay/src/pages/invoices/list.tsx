import { useListInvoices, ListInvoicesStatus } from "@workspace/api-client-react";
import { formatCurrency, formatDate, truncateAddress } from "@/lib/utils";

function AgingLabel({ dueDate, status }: { dueDate?: string | null; status: string }) {
  if (!dueDate || status === "paid" || status === "cancelled" || status === "draft") return null;
  const days = Math.round((new Date(dueDate).getTime() - Date.now()) / 86400000);
  const overdue = days < 0;
  const urgent = days >= 0 && days <= 3;
  const color = overdue ? "var(--arc-danger)" : urgent ? "var(--arc-gold)" : "var(--arc-muted-2)";
  const label = overdue ? `${Math.abs(days)}d overdue` : days === 0 ? "due today" : `${days}d left`;
  return (
    <div style={{ fontSize: 10, color, fontFamily: "'Space Mono', monospace", marginTop: 2, letterSpacing: "0.04em" }}>
      {label}
    </div>
  );
}
import { Link } from "wouter";
import { Plus, Search, Shield, FileText } from "lucide-react";
import { InvoiceStatusBadge } from "@/components/invoice-status-badge";
import { useState } from "react";

const STATUS_TABS = ["all", "pending", "paid", "overdue", "draft", "cancelled"] as const;

export default function InvoicesList() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  const statusParam = statusFilter !== "all" ? statusFilter as ListInvoicesStatus : undefined;
  const { data: invoices, isLoading } = useListInvoices(
    { status: statusParam },
    { query: { queryKey: ["/api/invoices", statusFilter] } }
  );

  const filtered = invoices?.filter(inv =>
    inv.title.toLowerCase().includes(search.toLowerCase()) ||
    inv.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
    inv.toAddress.toLowerCase().includes(search.toLowerCase())
  );

  const totalValue = filtered?.reduce((sum, inv) => sum + parseFloat(inv.amount), 0) ?? 0;
  const paidCount = filtered?.filter(i => i.status === "paid").length ?? 0;
  const paidPct = filtered?.length ? Math.round((paidCount / filtered.length) * 100) : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28, position: "relative" }}>

      {/* Background radial glow */}
      <div style={{
        position: "absolute", top: 0, right: 0, width: 500, height: 500,
        background: "radial-gradient(circle at top right, rgba(0,212,200,0.04), transparent 70%)",
        pointerEvents: "none", zIndex: 0,
      }} />

      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", gap: 28 }}>

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 11, letterSpacing: "0.15em", fontWeight: 700, marginBottom: 8 }}>
              {"{INVOICES}"}
            </div>
            <h1 style={{ fontSize: 34, fontWeight: 600, color: "var(--arc-white)", margin: 0, letterSpacing: "-0.02em" }}>Invoices</h1>
            <p style={{ color: "var(--arc-muted)", fontSize: 14, margin: "6px 0 0" }}>Manage and track your cross-border invoices.</p>
          </div>
          <Link
            href="/invoices/new"
            data-testid="button-create-invoice"
            style={{
              background: "var(--arc-teal)", color: "var(--arc-navy)",
              border: "none", padding: "11px 22px", borderRadius: 8,
              fontSize: 14, fontWeight: 600, cursor: "pointer",
              display: "flex", alignItems: "center", gap: 8,
              boxShadow: "0 0 24px rgba(0,212,200,0.18)",
              textDecoration: "none", fontFamily: "'Space Grotesk', system-ui, sans-serif",
            }}>
            <Plus size={16} strokeWidth={2.5} />
            Create Invoice
          </Link>
        </div>

        {/* Summary cards */}
        {!isLoading && filtered && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
            {[
              { label: "Total Volume", value: formatCurrency(String(totalValue.toFixed(2)), "USDC"), sub: `${filtered.length} invoices` },
              { label: "Paid", value: `${paidCount}`, sub: `${paidPct}% collection rate` },
              { label: "Pending", value: `${(filtered?.filter(i => i.status === "pending").length ?? 0)}`, sub: "awaiting payment" },
            ].map((s, i) => (
              <div key={i} style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 12, padding: 20 }}>
                <div style={{ color: "var(--arc-muted)", fontSize: 12, fontWeight: 500, marginBottom: 6 }}>{s.label}</div>
                <div style={{ color: "var(--arc-white)", fontSize: 26, fontWeight: 700, letterSpacing: "-0.02em", fontFamily: "'Space Mono', monospace" }}>{s.value}</div>
                <div style={{ color: "var(--arc-muted-2)", fontSize: 11, marginTop: 2 }}>{s.sub}</div>
              </div>
            ))}
          </div>
        )}

        {/* Filters */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          {/* Status tabs */}
          <div style={{ display: "flex", gap: 4 }}>
            {STATUS_TABS.map(tab => {
              const active = statusFilter === tab;
              return (
                <button key={tab} onClick={() => setStatusFilter(tab)} style={{
                  background: active ? "var(--arc-card-hover)" : "transparent",
                  color: active ? "var(--arc-white)" : "var(--arc-muted)",
                  border: active ? "1px solid var(--arc-border)" : "1px solid transparent",
                  padding: "7px 14px", borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: "pointer",
                  fontFamily: "'Space Grotesk', system-ui, sans-serif",
                  transition: "all 0.15s", textTransform: "capitalize",
                }}>
                  {tab}
                </button>
              );
            })}
          </div>

          {/* Search */}
          <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
            <Search size={14} style={{ position: "absolute", left: 12, color: "var(--arc-muted)", pointerEvents: "none" }} />
            <input
              type="search"
              placeholder="Search invoices..."
              data-testid="input-search-invoices"
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                background: "var(--arc-card)", color: "var(--arc-white)",
                border: "1px solid var(--arc-border)", padding: "8px 16px 8px 36px",
                borderRadius: 8, fontSize: 13, width: 240, outline: "none",
                fontFamily: "'Space Grotesk', system-ui, sans-serif",
              }}
            />
          </div>
        </div>

        {/* Table */}
        <div style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 12, overflow: "hidden" }}>
          {isLoading ? (
            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
              {[1,2,3,4,5].map(i => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <div style={{ background: "var(--arc-navy-3)", borderRadius: 4, height: 14, flex: 1 }} />
                  <div style={{ background: "var(--arc-navy-3)", borderRadius: 4, height: 14, width: 80 }} />
                </div>
              ))}
            </div>
          ) : filtered?.length === 0 ? (
            <div style={{ padding: "56px 24px", textAlign: "center", color: "var(--arc-muted)" }}>
              <FileText size={36} style={{ margin: "0 auto 12px", opacity: 0.3 }} />
              <h3 style={{ color: "var(--arc-white)", fontSize: 16, fontWeight: 600, margin: "0 0 4px" }}>No invoices found</h3>
              <p style={{ margin: 0, fontSize: 14 }}>Try adjusting your filters or create a new invoice.</p>
            </div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--arc-border)", background: "rgba(0,0,0,0.15)" }}>
                  {["Invoice", "Client", "Amount", "Status", "Date", ""].map((h, i) => (
                    <th key={i} style={{
                      padding: "14px 20px", color: "var(--arc-muted-2)", fontSize: 11,
                      fontWeight: 500, letterSpacing: "0.04em", textAlign: i === 5 ? "right" : "left",
                      fontFamily: "'Space Mono', monospace",
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered?.map((invoice, idx) => {
                  const isPaid = invoice.status === "paid";
                  return (
                    <tr key={invoice.id} style={{
                      borderBottom: "1px solid var(--arc-border)",
                      background: idx % 2 === 0 ? "transparent" : "rgba(13,27,46,0.4)",
                      position: "relative", transition: "background 0.15s",
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = "var(--arc-card-hover)"; }}
                    onMouseLeave={e => { e.currentTarget.style.background = idx % 2 === 0 ? "transparent" : "rgba(13,27,46,0.4)"; }}
                    >
                      {isPaid && (
                        <td style={{ padding: 0, width: 0, position: "relative" }}>
                          <div style={{
                            position: "absolute", left: 0, top: 0, bottom: 0, width: 2,
                            background: "var(--arc-teal)", boxShadow: "0 0 8px var(--arc-teal)",
                          }} />
                        </td>
                      )}
                      <td style={{ padding: "15px 20px" }} colSpan={isPaid ? 1 : undefined}>
                        <div style={{ color: "var(--arc-white)", fontWeight: 500, fontSize: 13 }}>{invoice.title}</div>
                        <div style={{ color: "var(--arc-muted-2)", fontSize: 11, fontFamily: "'Space Mono', monospace", marginTop: 2 }}>{invoice.invoiceNumber}</div>
                      </td>
                      <td style={{ padding: "15px 20px" }}>
                        <div style={{ color: "var(--arc-white)", fontSize: 13 }}>{invoice.toEmail || "—"}</div>
                        <div style={{ color: "var(--arc-muted-2)", fontSize: 11, fontFamily: "'Space Mono', monospace", marginTop: 2 }}>{truncateAddress(invoice.toAddress)}</div>
                      </td>
                      <td style={{ padding: "15px 20px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--arc-white)", fontSize: 13, fontWeight: 500, fontFamily: "'Space Mono', monospace" }}>
                          {invoice.privacyEnabled ? (
                            <><Shield size={12} style={{ color: "var(--arc-muted)" }} /><span style={{ color: "var(--arc-muted)", fontSize: 12, fontStyle: "italic" }}>Hidden</span></>
                          ) : (
                            formatCurrency(invoice.amount, invoice.currency)
                          )}
                        </div>
                      </td>
                      <td style={{ padding: "15px 20px" }}>
                        <InvoiceStatusBadge status={invoice.status} />
                      </td>
                      <td style={{ padding: "15px 20px" }}>
                        <div style={{ color: "var(--arc-muted)", fontSize: 12, fontFamily: "'Space Mono', monospace" }}>{formatDate(invoice.createdAt)}</div>
                        <AgingLabel dueDate={invoice.dueDate} status={invoice.status} />
                      </td>
                      <td style={{ padding: "15px 20px", textAlign: "right" }}>
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                          <Link
                            href={`/invoices/${invoice.id}`}
                            data-testid={`link-view-invoice-${invoice.id}`}
                            style={{
                              background: "transparent", border: "1px solid var(--arc-border)",
                              color: "var(--arc-muted)", padding: "5px 12px", borderRadius: 6,
                              fontSize: 12, textDecoration: "none", transition: "all 0.15s",
                            }}
                            onMouseEnter={e => { e.currentTarget.style.color = "var(--arc-white)"; e.currentTarget.style.borderColor = "var(--arc-muted-2)"; }}
                            onMouseLeave={e => { e.currentTarget.style.color = "var(--arc-muted)"; e.currentTarget.style.borderColor = "var(--arc-border)"; }}
                          >
                            View
                          </Link>
                          <Link
                            href={`/pay/${invoice.id}`}
                            style={{
                              background: "transparent", border: "1px solid var(--arc-border)",
                              color: "var(--arc-muted)", padding: "5px 12px", borderRadius: 6,
                              fontSize: 12, textDecoration: "none", transition: "all 0.15s",
                            }}
                            onMouseEnter={e => { e.currentTarget.style.color = "var(--arc-teal)"; e.currentTarget.style.borderColor = "var(--arc-teal-dim)"; }}
                            onMouseLeave={e => { e.currentTarget.style.color = "var(--arc-muted)"; e.currentTarget.style.borderColor = "var(--arc-border)"; }}
                          >
                            Pay Link
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

      </div>
    </div>
  );
}
