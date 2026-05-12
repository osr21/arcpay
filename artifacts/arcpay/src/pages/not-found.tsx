import { Link } from "wouter";

export default function NotFound() {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
      <div style={{ textAlign: "center", maxWidth: 420 }}>
        <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 11, letterSpacing: "0.15em", fontWeight: 700, marginBottom: 16 }}>
          {"{404}"}
        </div>
        <div style={{ fontSize: 80, fontWeight: 700, color: "var(--arc-white)", letterSpacing: "-0.04em", lineHeight: 1, fontFamily: "'Space Mono', monospace", marginBottom: 8 }}>
          404
        </div>
        <h2 style={{ color: "var(--arc-white)", fontSize: 20, fontWeight: 600, margin: "0 0 8px" }}>Page Not Found</h2>
        <p style={{ color: "var(--arc-muted)", fontSize: 14, margin: "0 0 28px" }}>
          This page doesn't exist or has been moved.
        </p>
        <Link href="/" style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          background: "var(--arc-teal)", color: "var(--arc-navy)",
          padding: "11px 22px", borderRadius: 8, fontSize: 14, fontWeight: 600,
          textDecoration: "none", boxShadow: "0 0 20px rgba(0,212,200,0.2)",
        }}>
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
