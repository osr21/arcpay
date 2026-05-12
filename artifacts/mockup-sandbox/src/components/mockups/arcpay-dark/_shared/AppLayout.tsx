import "./_group.css";
import { ReactNode } from "react";

const NAV_ITEMS = [
  { icon: "⬡", label: "Dashboard",  active: false },
  { icon: "≡", label: "Invoices",   active: false },
  { icon: "↗", label: "Payments",   active: false },
  { icon: "◎", label: "Contracts",  active: false },
];

interface AppLayoutProps {
  children: ReactNode;
  activeNav?: string;
}

export function AppLayout({ children, activeNav = "Dashboard" }: AppLayoutProps) {
  return (
    <div style={{ fontFamily: "var(--arc-font-sans)", background: "var(--arc-navy)", minHeight: "100vh", display: "flex", flexDirection: "column" }}>

      {/* Top navbar */}
      <header style={{
        height: 60,
        background: "rgba(7,14,26,0.95)",
        borderBottom: "1px solid var(--arc-border)",
        display: "flex",
        alignItems: "center",
        padding: "0 24px",
        gap: 20,
        flexShrink: 0,
        backdropFilter: "blur(12px)",
        position: "sticky",
        top: 0,
        zIndex: 50,
      }}>
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginRight: 8 }}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M14 2L26 8.5V19.5L14 26L2 19.5V8.5L14 2Z" stroke="var(--arc-teal)" strokeWidth="1.5" fill="none"/>
            <path d="M14 7L21 11V17L14 21L7 17V11L14 7Z" fill="var(--arc-teal)" opacity="0.2"/>
            <circle cx="14" cy="14" r="2.5" fill="var(--arc-teal)"/>
          </svg>
          <span style={{ fontWeight: 700, fontSize: 16, color: "var(--arc-white)", letterSpacing: "-0.02em" }}>ArcPay</span>
          <span style={{
            fontSize: 9, fontFamily: "var(--arc-font-mono)", color: "var(--arc-gold)",
            background: "rgba(201,168,76,0.12)", border: "1px solid rgba(201,168,76,0.25)",
            padding: "2px 6px", borderRadius: 3, letterSpacing: "0.1em",
          }}>TESTNET</span>
        </div>

        {/* Nav links */}
        <nav style={{ display: "flex", alignItems: "center", gap: 4, flex: 1 }}>
          {NAV_ITEMS.map(item => (
            <a key={item.label} href="#" style={{
              padding: "6px 14px",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 500,
              color: activeNav === item.label ? "var(--arc-white)" : "var(--arc-muted)",
              background: activeNav === item.label ? "var(--arc-card)" : "transparent",
              border: activeNav === item.label ? "1px solid var(--arc-border)" : "1px solid transparent",
              textDecoration: "none",
              transition: "all 0.15s",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}>
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right side */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 6,
            background: "var(--arc-card)", border: "1px solid var(--arc-border)",
            padding: "6px 12px", borderRadius: 8,
          }}>
            <div style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--arc-teal)", boxShadow: "0 0 6px var(--arc-teal)" }} />
            <span style={{ fontSize: 11, fontFamily: "var(--arc-font-mono)", color: "var(--arc-muted)", letterSpacing: "0.04em" }}>0x3f4a…8b2c</span>
          </div>
          <div style={{
            width: 32, height: 32, borderRadius: "50%",
            background: "linear-gradient(135deg, var(--arc-teal), #0066FF)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 12, fontWeight: 700, color: "var(--arc-navy)",
          }}>AP</div>
        </div>
      </header>

      {/* Page content */}
      <main style={{ flex: 1, overflow: "auto" }}>
        {children}
      </main>
    </div>
  );
}
