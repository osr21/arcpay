/**
 * usePdfExport — generates a clean A4 invoice PDF using jsPDF.
 * No html2canvas needed — draws directly with jsPDF primitives
 * for reliable cross-browser rendering and no CORS issues.
 */
import { useCallback, useState } from "react";

interface InvoiceForPdf {
  invoiceNumber: string;
  title: string;
  description?: string | null;
  amount: string;
  currency: string;
  status: string;
  fromAddress: string;
  toAddress: string;
  toEmail?: string | null;
  createdAt: string;
  dueDate?: string | null;
  paidAt?: string | null;
  txHash?: string | null;
  sourceChain?: string | null;
  privacyEnabled?: boolean;
}

function fmtDate(d: string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

function trunc(addr: string) {
  if (!addr || addr.length < 12) return addr;
  return `${addr.slice(0, 8)}...${addr.slice(-6)}`;
}

export function usePdfExport() {
  const [isExporting, setIsExporting] = useState(false);

  const exportPdf = useCallback(async (invoice: InvoiceForPdf) => {
    setIsExporting(true);
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });

      const W = 210;
      const margin = 18;
      const colRight = W - margin;
      let y = 0;

      // ── Header bar ──────────────────────────────────────────────────────
      doc.setFillColor(7, 14, 26); // --arc-navy
      doc.rect(0, 0, W, 38, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.setTextColor(0, 212, 200); // --arc-teal
      doc.text("ArcPay", margin, 16);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(122, 155, 190);
      doc.text("Cross-border stablecoin invoicing on Arc Network", margin, 22);

      doc.setFont("courier", "normal");
      doc.setFontSize(7);
      doc.setTextColor(122, 155, 190);
      doc.text("Arc Testnet · testnet.arcscan.app", margin, 28);

      // Invoice number top-right
      doc.setFont("courier", "bold");
      doc.setFontSize(10);
      doc.setTextColor(201, 168, 76); // --arc-gold
      doc.text(`{${invoice.invoiceNumber}}`, colRight, 16, { align: "right" });

      // Status badge
      const statusColor: Record<string, [number, number, number]> = {
        paid: [0, 212, 200], pending: [201, 168, 76], overdue: [239, 68, 68],
        draft: [122, 155, 190], cancelled: [100, 120, 140],
      };
      const [sr, sg, sb] = statusColor[invoice.status] ?? [122, 155, 190];
      doc.setFillColor(sr, sg, sb);
      doc.setFontSize(7);
      doc.setTextColor(7, 14, 26);
      doc.setFont("helvetica", "bold");
      const statusText = invoice.status.toUpperCase();
      const sw = doc.getTextWidth(statusText) + 6;
      doc.roundedRect(colRight - sw, 20, sw, 7, 1.5, 1.5, "F");
      doc.text(statusText, colRight - sw / 2, 25.2, { align: "center" });

      y = 46;

      // ── Title ────────────────────────────────────────────────────────────
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.setTextColor(240, 244, 255);
      doc.text(invoice.title, margin, y);
      y += 8;

      if (invoice.description) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(122, 155, 190);
        const lines = doc.splitTextToSize(invoice.description, W - margin * 2);
        doc.text(lines, margin, y);
        y += lines.length * 4.5 + 4;
      }

      // ── Amount ───────────────────────────────────────────────────────────
      y += 4;
      doc.setFillColor(13, 24, 42);
      doc.roundedRect(margin, y, W - margin * 2, 22, 3, 3, "F");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(122, 155, 190);
      doc.text("AMOUNT DUE", margin + 6, y + 7);

      if (invoice.privacyEnabled) {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(13);
        doc.setTextColor(100, 120, 140);
        doc.text("Hidden (privacy mode enabled)", margin + 6, y + 16);
      } else {
        doc.setFont("courier", "bold");
        doc.setFontSize(22);
        doc.setTextColor(240, 244, 255);
        doc.text(`${parseFloat(invoice.amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, margin + 6, y + 17);
        doc.setFontSize(13);
        doc.setTextColor(0, 212, 200);
        const amtWidth = doc.getTextWidth(`${parseFloat(invoice.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}`);
        doc.text(invoice.currency, margin + 10 + amtWidth, y + 17);

        // Protocol fee note
        const fee = parseFloat(invoice.amount) * 0.003;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        doc.setTextColor(100, 120, 140);
        doc.text(`0.30% protocol fee: ${fee.toFixed(6)} ${invoice.currency} · Payee receives: ${(parseFloat(invoice.amount) - fee).toFixed(6)} ${invoice.currency}`, colRight, y + 17, { align: "right" });
      }
      y += 28;

      // ── Parties ──────────────────────────────────────────────────────────
      const halfW = (W - margin * 2 - 8) / 2;
      // From box
      doc.setFillColor(13, 24, 42);
      doc.roundedRect(margin, y, halfW, 26, 2, 2, "F");
      doc.setFont("courier", "bold");
      doc.setFontSize(7);
      doc.setTextColor(201, 168, 76);
      doc.text("FROM", margin + 5, y + 7);
      doc.setFont("courier", "normal");
      doc.setFontSize(8);
      doc.setTextColor(240, 244, 255);
      doc.text(trunc(invoice.fromAddress), margin + 5, y + 14);

      // To box
      doc.setFillColor(13, 24, 42);
      doc.roundedRect(margin + halfW + 8, y, halfW, 26, 2, 2, "F");
      doc.setFont("courier", "bold");
      doc.setFontSize(7);
      doc.setTextColor(201, 168, 76);
      doc.text("BILLED TO", margin + halfW + 13, y + 7);
      doc.setFont("courier", "normal");
      doc.setFontSize(8);
      doc.setTextColor(240, 244, 255);
      doc.text(trunc(invoice.toAddress), margin + halfW + 13, y + 14);
      if (invoice.toEmail) {
        doc.setFontSize(7);
        doc.setTextColor(122, 155, 190);
        doc.text(invoice.toEmail, margin + halfW + 13, y + 20);
      }
      y += 32;

      // ── Dates table ───────────────────────────────────────────────────────
      const dateRows = [
        ["Created", fmtDate(invoice.createdAt)],
        ["Due Date", fmtDate(invoice.dueDate) ],
        ...(invoice.paidAt ? [["Settled At", fmtDate(invoice.paidAt)]] : []),
        ...(invoice.sourceChain ? [["Source Chain", invoice.sourceChain]] : []),
      ];
      doc.setFillColor(13, 24, 42);
      doc.roundedRect(margin, y, W - margin * 2, dateRows.length * 9 + 4, 2, 2, "F");
      dateRows.forEach(([label, value], i) => {
        const rowY = y + 9 + i * 9;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(122, 155, 190);
        doc.text(label, margin + 5, rowY);
        doc.setFont("courier", "normal");
        doc.setTextColor(240, 244, 255);
        doc.text(value, colRight - 5, rowY, { align: "right" });
        if (i < dateRows.length - 1) {
          doc.setDrawColor(20, 35, 60);
          doc.line(margin + 5, rowY + 3, colRight - 5, rowY + 3);
        }
      });
      y += dateRows.length * 9 + 10;

      // ── Tx hash (if paid) ─────────────────────────────────────────────────
      if (invoice.txHash) {
        doc.setFillColor(0, 40, 36);
        doc.roundedRect(margin, y, W - margin * 2, 16, 2, 2, "F");
        doc.setFont("courier", "bold");
        doc.setFontSize(7);
        doc.setTextColor(0, 212, 200);
        doc.text("SETTLEMENT TX", margin + 5, y + 6);
        doc.setFont("courier", "normal");
        doc.setFontSize(6.5);
        doc.text(invoice.txHash, margin + 5, y + 12);
        y += 22;
      }

      // ── Footer ────────────────────────────────────────────────────────────
      const pageH = 297;
      doc.setFillColor(7, 14, 26);
      doc.rect(0, pageH - 14, W, 14, "F");
      doc.setFont("courier", "normal");
      doc.setFontSize(6.5);
      doc.setTextColor(60, 90, 120);
      doc.text("Generated by ArcPay · arcpay.replit.app · Arc Network escrow smart contracts", W / 2, pageH - 6, { align: "center" });

      doc.save(`ArcPay-${invoice.invoiceNumber}.pdf`);
    } finally {
      setIsExporting(false);
    }
  }, []);

  return { exportPdf, isExporting };
}
