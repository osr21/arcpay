import { InvoiceStatus } from "@workspace/api-client-react";

const STATUS_STYLE: Record<string, { bg: string; color: string; border: string }> = {
  pending:   { bg: "rgba(201,168,76,0.1)",   color: "#C9A84C",  border: "rgba(201,168,76,0.25)" },
  paid:      { bg: "rgba(0,212,200,0.1)",    color: "#00D4C8",  border: "rgba(0,212,200,0.25)" },
  overdue:   { bg: "rgba(239,68,68,0.1)",    color: "#EF4444",  border: "rgba(239,68,68,0.25)" },
  draft:     { bg: "rgba(122,155,190,0.1)",  color: "#7A9BBE",  border: "rgba(122,155,190,0.2)" },
  cancelled: { bg: "rgba(74,106,142,0.1)",   color: "#4A6A8E",  border: "rgba(74,106,142,0.2)" },
};

export function InvoiceStatusBadge({ status }: { status: string }) {
  const s = STATUS_STYLE[status] ?? { bg: "rgba(0,212,200,0.1)", color: "#00D4C8", border: "rgba(0,212,200,0.25)" };
  return (
    <span style={{
      display: "inline-flex", alignItems: "center",
      padding: "3px 9px", borderRadius: 999,
      fontSize: 10, fontWeight: 700,
      letterSpacing: "0.08em", textTransform: "uppercase",
      background: s.bg, color: s.color,
      border: `1px solid ${s.border}`,
      fontFamily: "'Space Mono', monospace",
      boxShadow: status === "paid" ? "0 0 8px rgba(0,212,200,0.12)" : "none",
    }}>
      {status}
    </span>
  );
}
