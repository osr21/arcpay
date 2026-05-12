import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { ConnectWalletButton } from "./connect-wallet-button";
import { useWallet } from "@/contexts/wallet-context";
import { truncateAddress } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/",           label: "Dashboard",       match: (l: string) => l === "/" },
  { href: "/invoices",   label: "Invoices",        match: (l: string) => l.startsWith("/invoices") },
  { href: "/analytics",  label: "Analytics",       match: (l: string) => l === "/analytics" },
  { href: "/contracts",  label: "Smart Contracts", match: (l: string) => l === "/contracts" },
  { href: "/mainnet",    label: "Mainnet Prep",    match: (l: string) => l === "/mainnet", badge: "NEW" },
];

const CHAIN_ID = parseInt(import.meta.env.VITE_CHAIN_ID ?? "0");
const NETWORK_LABEL = CHAIN_ID === 4564 ? "MAINNET" : CHAIN_ID === 5042002 ? "TESTNET" : "TESTNET";
const NETWORK_GOLD = CHAIN_ID === 4564;

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { address, isConnected } = useWallet();

  return (
    <div style={{ minHeight: "100vh", background: "var(--arc-navy)", display: "flex", flexDirection: "column", fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>

      {/* Top navbar */}
      <header style={{
        height: 60,
        background: "rgba(7,14,26,0.97)",
        borderBottom: "1px solid var(--arc-border)",
        display: "flex",
        alignItems: "center",
        padding: "0 24px",
        gap: 24,
        flexShrink: 0,
        backdropFilter: "blur(12px)",
        position: "sticky",
        top: 0,
        zIndex: 50,
      }}>
        {/* Logo */}
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", marginRight: 8 }}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M14 2L26 8.5V19.5L14 26L2 19.5V8.5L14 2Z" stroke="var(--arc-teal)" strokeWidth="1.5" fill="none"/>
            <path d="M14 7L21 11V17L14 21L7 17V11L14 7Z" fill="var(--arc-teal)" fillOpacity="0.2"/>
            <circle cx="14" cy="14" r="2.5" fill="var(--arc-teal)"/>
          </svg>
          <span style={{ fontWeight: 700, fontSize: 16, color: "var(--arc-white)", letterSpacing: "-0.02em" }}>ArcPay</span>
          <span style={{
            fontSize: 9, fontFamily: "'Space Mono', monospace",
            color: NETWORK_GOLD ? "var(--arc-teal)" : "var(--arc-gold)",
            background: NETWORK_GOLD ? "rgba(0,212,200,0.12)" : "rgba(201,168,76,0.12)",
            border: NETWORK_GOLD ? "1px solid rgba(0,212,200,0.25)" : "1px solid rgba(201,168,76,0.25)",
            padding: "2px 6px", borderRadius: 3, letterSpacing: "0.1em",
          }}>{NETWORK_LABEL}</span>
        </Link>

        {/* Nav links */}
        <nav style={{ display: "flex", alignItems: "center", gap: 4, flex: 1 }}>
          {NAV_LINKS.map(({ href, label, match, badge }) => {
            const active = match(location);
            return (
              <Link key={href} href={href} style={{
                padding: "6px 14px",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 500,
                color: active ? "var(--arc-white)" : "var(--arc-muted)",
                background: active ? "var(--arc-card)" : "transparent",
                border: active ? "1px solid var(--arc-border)" : "1px solid transparent",
                textDecoration: "none",
                transition: "all 0.15s",
                display: "flex", alignItems: "center", gap: 6,
              }}>
                {label}
                {badge && (
                  <span style={{
                    fontSize: 8, fontFamily: "'Space Mono', monospace", fontWeight: 700,
                    color: "var(--arc-teal)", background: "rgba(0,212,200,0.12)",
                    border: "1px solid rgba(0,212,200,0.2)",
                    padding: "1px 5px", borderRadius: 3, letterSpacing: "0.06em",
                  }}>{badge}</span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right side — wallet */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {isConnected && address ? (
            <div style={{
              display: "flex", alignItems: "center", gap: 6,
              background: "var(--arc-card)", border: "1px solid var(--arc-border)",
              padding: "6px 12px", borderRadius: 8,
            }}>
              <div style={{ position: "relative", width: 7, height: 7 }}>
                <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "var(--arc-teal)", boxShadow: "0 0 6px var(--arc-teal)" }} />
              </div>
              <span style={{ fontSize: 11, fontFamily: "'Space Mono', monospace", color: "var(--arc-muted)", letterSpacing: "0.04em" }}>
                {truncateAddress(address)}
              </span>
            </div>
          ) : (
            <ConnectWalletButton />
          )}
        </div>
      </header>

      {/* Page content */}
      <main style={{ flex: 1, overflow: "auto" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "40px 32px" }}>
          {children}
        </div>
      </main>

      {/* Bottom network status bar */}
      <footer style={{
        borderTop: "1px solid var(--arc-border)",
        background: "rgba(7,14,26,0.97)",
        padding: "8px 24px",
        display: "flex",
        alignItems: "center",
        gap: 20,
        fontSize: 11,
        fontFamily: "'Space Mono', monospace",
        color: "var(--arc-muted-2)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div style={{ position: "relative", width: 6, height: 6, flexShrink: 0 }}>
            <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "var(--arc-teal)", boxShadow: "0 0 4px var(--arc-teal)" }} />
          </div>
          <span>{CHAIN_ID === 4564 ? "Arc Mainnet" : "Arc Testnet"}</span>
        </div>
        <span style={{ color: "var(--arc-border)" }}>|</span>
        <span>Chain ID {CHAIN_ID === 4564 ? "4564" : "5042002"}</span>
        <span style={{ color: "var(--arc-border)" }}>|</span>
        <span>0.54s avg confirmation</span>
      </footer>
    </div>
  );
}
