import { useGetInvoice, useUpdateInvoice, useDeleteInvoice, getGetInvoiceQueryKey, getListInvoicesQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatDate, formatDateTime, truncateAddress } from "@/lib/utils";
import { Link, useRoute, useLocation } from "wouter";
import { ArrowLeft, Copy, ExternalLink, Shield, Trash2, Send, CheckCircle2, Clock, AlertCircle, Loader2, Share2, Download } from "lucide-react";
import { InvoiceStatusBadge } from "@/components/invoice-status-badge";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { usePdfExport } from "@/hooks/use-pdf-export";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: "var(--arc-muted-2)", letterSpacing: "0.07em", textTransform: "uppercase", fontFamily: "'Space Mono', monospace" }}>{label}</div>
      <div style={{ color: "var(--arc-white)", fontSize: 14 }}>{children}</div>
    </div>
  );
}

export default function InvoiceDetail() {
  const [, params] = useRoute("/invoices/:id");
  const id = params?.id ? parseInt(params.id, 10) : 0;
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { exportPdf, isExporting } = usePdfExport();

  const { data: invoice, isLoading } = useGetInvoice(id, {
    query: { enabled: !!id, queryKey: getGetInvoiceQueryKey(id) }
  });

  const updateInvoice = useUpdateInvoice();
  const deleteInvoice = useDeleteInvoice();

  const handleCopyLink = () => {
    const url = `${window.location.origin}/pay/${id}`;
    navigator.clipboard.writeText(url);
    toast({ title: "Payment link copied", description: "Share this URL with your client to collect payment." });
  };

  const handleUpdateStatus = (status: "pending" | "cancelled") => {
    updateInvoice.mutate(
      { id, data: { status } },
      {
        onSuccess: (data) => {
          queryClient.setQueryData(getGetInvoiceQueryKey(id), data);
          toast({ title: "Status updated", description: `Invoice marked as ${status}.` });
        },
      }
    );
  };

  const handleDelete = () => {
    deleteInvoice.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListInvoicesQueryKey() });
          toast({ title: "Invoice deleted", description: "The invoice has been removed." });
          setLocation("/invoices");
        },
      }
    );
  };

  if (isLoading || !invoice) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 320 }}>
        <Loader2 size={28} style={{ color: "var(--arc-teal)", animation: "spin 1s linear infinite" }} />
        <style>{`@keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }`}</style>
      </div>
    );
  }

  const explorerBase = "https://testnet.arcscan.app/tx/";
  const dueDateMs = invoice.dueDate ? new Date(invoice.dueDate).getTime() : null;
  const daysUntilDue = dueDateMs ? Math.round((dueDateMs - Date.now()) / 86400000) : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>

      {/* Header row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Link href="/invoices" style={{
            width: 36, height: 36, borderRadius: 8, border: "1px solid var(--arc-border)",
            background: "var(--arc-card)", display: "flex", alignItems: "center", justifyContent: "center",
            color: "var(--arc-muted)", textDecoration: "none", flexShrink: 0,
          }}>
            <ArrowLeft size={15} />
          </Link>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <h1 style={{ fontSize: 26, fontWeight: 700, color: "var(--arc-white)", margin: 0, fontFamily: "'Space Mono', monospace", letterSpacing: "-0.02em" }}>
                {invoice.invoiceNumber}
              </h1>
              <InvoiceStatusBadge status={invoice.status} />
              {invoice.privacyEnabled && (
                <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "var(--arc-muted)", background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)", padding: "3px 8px", borderRadius: 4 }}>
                  <Shield size={11} /> Amount Hidden
                </span>
              )}
            </div>
            <p style={{ color: "var(--arc-muted)", fontSize: 14, margin: "4px 0 0" }}>{invoice.title}</p>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {/* PDF Export */}
          <button
            onClick={() => exportPdf({
              invoiceNumber: invoice.invoiceNumber,
              title: invoice.title,
              description: invoice.description,
              amount: invoice.amount,
              currency: invoice.currency,
              status: invoice.status,
              fromAddress: invoice.fromAddress,
              toAddress: invoice.toAddress,
              toEmail: invoice.toEmail,
              createdAt: invoice.createdAt,
              dueDate: invoice.dueDate,
              paidAt: invoice.paidAt,
              txHash: invoice.txHash,
              sourceChain: invoice.sourceChain,
              privacyEnabled: invoice.privacyEnabled,
            })}
            disabled={isExporting}
            style={{ display: "flex", alignItems: "center", gap: 7, background: "var(--arc-card)", border: "1px solid var(--arc-border)", color: "var(--arc-muted)", padding: "9px 16px", borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "'Space Grotesk', system-ui, sans-serif", transition: "all 0.15s" }}
            onMouseEnter={e => { e.currentTarget.style.color = "var(--arc-white)"; e.currentTarget.style.borderColor = "var(--arc-muted-2)"; }}
            onMouseLeave={e => { e.currentTarget.style.color = "var(--arc-muted)"; e.currentTarget.style.borderColor = "var(--arc-border)"; }}
          >
            {isExporting ? <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> : <Download size={14} />}
            {isExporting ? "Generating…" : "Export PDF"}
          </button>

          {invoice.status === "draft" && (
            <button
              onClick={() => handleUpdateStatus("pending")}
              disabled={updateInvoice.isPending}
              style={{ display: "flex", alignItems: "center", gap: 7, background: "var(--arc-teal)", color: "var(--arc-navy)", border: "none", padding: "9px 16px", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "'Space Grotesk', system-ui, sans-serif" }}
            >
              <Send size={14} /> Mark Pending
            </button>
          )}
          {(invoice.status === "pending" || invoice.status === "overdue") && (
            <>
              <button
                onClick={handleCopyLink}
                style={{ display: "flex", alignItems: "center", gap: 7, background: "var(--arc-card)", border: "1px solid var(--arc-border)", color: "var(--arc-muted)", padding: "9px 16px", borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "'Space Grotesk', system-ui, sans-serif", transition: "all 0.15s" }}
                onMouseEnter={e => { e.currentTarget.style.color = "var(--arc-white)"; e.currentTarget.style.borderColor = "var(--arc-muted-2)"; }}
                onMouseLeave={e => { e.currentTarget.style.color = "var(--arc-muted)"; e.currentTarget.style.borderColor = "var(--arc-border)"; }}
              >
                <Copy size={14} /> Copy Payment Link
              </button>
              <Link href={`/pay/${id}`} target="_blank" style={{ display: "flex", alignItems: "center", gap: 7, background: "var(--arc-teal)", color: "var(--arc-navy)", padding: "9px 16px", borderRadius: 8, fontSize: 13, fontWeight: 600, textDecoration: "none", boxShadow: "0 0 16px rgba(0,212,200,0.18)" }}>
                <Share2 size={14} /> Payment Page <ExternalLink size={12} />
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Due date warning */}
      {daysUntilDue !== null && invoice.status === "pending" && (
        <div style={{
          display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", borderRadius: 10,
          background: daysUntilDue < 0 ? "rgba(239,68,68,0.08)" : daysUntilDue <= 3 ? "rgba(201,168,76,0.08)" : "rgba(0,212,200,0.06)",
          border: `1px solid ${daysUntilDue < 0 ? "rgba(239,68,68,0.2)" : daysUntilDue <= 3 ? "rgba(201,168,76,0.2)" : "rgba(0,212,200,0.15)"}`,
          fontSize: 13,
          color: daysUntilDue < 0 ? "var(--arc-danger)" : daysUntilDue <= 3 ? "var(--arc-gold)" : "var(--arc-teal)",
        }}>
          {daysUntilDue < 0 ? <AlertCircle size={15} /> : <Clock size={15} />}
          {daysUntilDue < 0
            ? `Overdue by ${Math.abs(daysUntilDue)} day${Math.abs(daysUntilDue) !== 1 ? "s" : ""}`
            : daysUntilDue === 0
            ? "Due today"
            : `Due in ${daysUntilDue} day${daysUntilDue !== 1 ? "s" : ""}`}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 20, alignItems: "start" }}>

        {/* Main content */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

          {/* Invoice details card */}
          <div style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 12, padding: 28 }}>
            <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 10, letterSpacing: "0.1em", fontWeight: 700, marginBottom: 20 }}>{"{INVOICE DETAILS}"}</div>

            {/* Amount */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 0", borderTop: "1px solid var(--arc-border)", borderBottom: "1px solid var(--arc-border)", marginBottom: 24 }}>
              <span style={{ color: "var(--arc-muted)", fontSize: 13 }}>Amount Due</span>
              {invoice.privacyEnabled ? (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Shield size={16} style={{ color: "var(--arc-muted)" }} />
                  <span style={{ color: "var(--arc-muted)", fontStyle: "italic" }}>Hidden</span>
                </div>
              ) : (
                <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 32, fontWeight: 700, color: "var(--arc-white)", letterSpacing: "-0.02em" }}>
                  {formatCurrency(invoice.amount, invoice.currency)}
                </span>
              )}
            </div>

            {/* Grid of details */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>
              <DetailRow label="From">
                <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 13 }}>{truncateAddress(invoice.fromAddress)}</span>
              </DetailRow>
              <DetailRow label="Billed To">
                <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 13 }}>{truncateAddress(invoice.toAddress)}</span>
                {invoice.toEmail && <div style={{ color: "var(--arc-muted)", fontSize: 12, marginTop: 2 }}>{invoice.toEmail}</div>}
              </DetailRow>
              <DetailRow label="Created">{formatDate(invoice.createdAt)}</DetailRow>
              <DetailRow label="Due Date">{invoice.dueDate ? formatDate(invoice.dueDate) : "Upon receipt"}</DetailRow>
            </div>

            {invoice.description && (
              <DetailRow label="Description">
                <div style={{ background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)", borderRadius: 8, padding: "12px 14px", fontSize: 13, lineHeight: 1.6, color: "var(--arc-muted)", marginTop: 4, whiteSpace: "pre-wrap" }}>
                  {invoice.description}
                </div>
              </DetailRow>
            )}
          </div>

          {/* Settlement card — only when paid */}
          {invoice.status === "paid" && (
            <div style={{ background: "rgba(0,212,200,0.05)", border: "1px solid rgba(0,212,200,0.2)", borderRadius: 12, padding: 28 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
                <CheckCircle2 size={18} style={{ color: "var(--arc-teal)" }} />
                <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-teal)", fontSize: 13, fontWeight: 700 }}>PAYMENT SETTLEMENT</div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <DetailRow label="Settled At">{formatDateTime(invoice.paidAt)}</DetailRow>
                <DetailRow label="Source Chain">
                  <span style={{ textTransform: "capitalize" }}>{invoice.sourceChain || "Arc Network"}</span>
                </DetailRow>
                {invoice.txHash && (
                  <div style={{ gridColumn: "1 / -1" }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: "var(--arc-muted-2)", letterSpacing: "0.07em", textTransform: "uppercase", fontFamily: "'Space Mono', monospace", marginBottom: 6 }}>Transaction Hash</div>
                    <a
                      href={`${explorerBase}${invoice.txHash}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--arc-teal)", fontSize: 13, fontFamily: "'Space Mono', monospace", textDecoration: "none", wordBreak: "break-all" }}
                    >
                      {invoice.txHash} <ExternalLink size={12} style={{ flexShrink: 0 }} />
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Management card */}
          <div style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 12, padding: 20 }}>
            <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 10, letterSpacing: "0.1em", fontWeight: 700, marginBottom: 16 }}>{"{MANAGEMENT}"}</div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
              {[
                ["Invoice ID", `#${invoice.id}`],
                ["Network", "Arc Testnet"],
                ["Currency", invoice.currency],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                  <span style={{ color: "var(--arc-muted)" }}>{k}</span>
                  <span style={{ color: "var(--arc-white)", fontWeight: 500, fontFamily: k === "Invoice ID" ? "'Space Mono', monospace" : "inherit" }}>
                    {k === "Network"
                      ? <><span style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: "var(--arc-teal)", marginRight: 6 }} />{v}</>
                      : v}
                  </span>
                </div>
              ))}
            </div>

            <div style={{ borderTop: "1px solid var(--arc-border)", paddingTop: 16, display: "flex", flexDirection: "column", gap: 8 }}>
              {/* Copy link */}
              {(invoice.status === "pending" || invoice.status === "overdue") && (
                <button
                  onClick={handleCopyLink}
                  style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, background: "var(--arc-teal-dim)", border: "1px solid rgba(0,212,200,0.2)", color: "var(--arc-teal)", padding: "10px", borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "'Space Grotesk', system-ui, sans-serif" }}
                >
                  <Copy size={14} /> Copy Payment Link
                </button>
              )}

              {/* Cancel invoice */}
              {(invoice.status === "pending" || invoice.status === "overdue") && (
                <button
                  onClick={() => handleUpdateStatus("cancelled")}
                  disabled={updateInvoice.isPending}
                  style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, background: "transparent", border: "1px solid var(--arc-border)", color: "var(--arc-muted)", padding: "10px", borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "'Space Grotesk', system-ui, sans-serif", transition: "all 0.15s" }}
                  onMouseEnter={e => { e.currentTarget.style.color = "var(--arc-white)"; e.currentTarget.style.borderColor = "var(--arc-muted-2)"; }}
                  onMouseLeave={e => { e.currentTarget.style.color = "var(--arc-muted)"; e.currentTarget.style.borderColor = "var(--arc-border)"; }}
                >
                  <Clock size={14} /> Cancel Invoice
                </button>
              )}

              {/* Delete invoice */}
              <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <AlertDialogTrigger asChild>
                  <button style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "var(--arc-danger)", padding: "10px", borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "'Space Grotesk', system-ui, sans-serif", transition: "all 0.15s" }}>
                    <Trash2 size={14} /> Delete Invoice
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", color: "var(--arc-white)" }}>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this invoice?</AlertDialogTitle>
                    <AlertDialogDescription style={{ color: "var(--arc-muted)" }}>
                      This permanently removes the invoice from ArcPay. On-chain records remain on Arc Network regardless.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel style={{ background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)", color: "var(--arc-muted)" }}>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} style={{ background: "var(--arc-danger)", color: "white" }}>Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          {/* Share card */}
          {(invoice.status === "pending" || invoice.status === "overdue") && (
            <div style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 12, padding: 20 }}>
              <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 10, letterSpacing: "0.1em", fontWeight: 700, marginBottom: 12 }}>{"{SHARE}"}</div>
              <p style={{ color: "var(--arc-muted)", fontSize: 12, margin: "0 0 12px", lineHeight: 1.5 }}>
                Send this link to your client to collect payment via Arc Network escrow.
              </p>
              <div style={{ background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)", borderRadius: 8, padding: "10px 12px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 10, color: "var(--arc-muted-2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {`${typeof window !== "undefined" ? window.location.origin : ""}/pay/${id}`}
                </span>
                <button
                  onClick={handleCopyLink}
                  style={{ background: "transparent", border: "none", color: "var(--arc-teal)", cursor: "pointer", padding: 4, flexShrink: 0 }}
                >
                  <Copy size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }`}</style>
    </div>
  );
}
