/**
 * Mainnet Readiness page — interactive checklist + live env/RPC status
 * for deploying ArcPay to Arc Network Mainnet.
 */
import { useState, useEffect } from "react";
import {
  CheckCircle2, Circle, AlertCircle, ExternalLink, Copy,
  RefreshCw, Loader2, Terminal, Shield, Zap, Globe2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// ── Types ────────────────────────────────────────────────────────────────────

type Status = "done" | "warn" | "pending" | "blocked";

interface CheckItem {
  id: string;
  label: string;
  detail: string;
  status: Status;
  action?: { label: string; href?: string; copy?: string };
}

interface Section {
  id: string;
  title: string;
  mono: string;
  items: CheckItem[];
}

// ── Status helpers ────────────────────────────────────────────────────────────

const STATUS_COLOR: Record<Status, string> = {
  done: "var(--arc-teal)",
  warn: "var(--arc-gold)",
  pending: "rgba(122,155,190,0.4)",
  blocked: "var(--arc-danger)",
};

const STATUS_BG: Record<Status, string> = {
  done: "rgba(0,212,200,0.08)",
  warn: "rgba(201,168,76,0.08)",
  pending: "rgba(122,155,190,0.06)",
  blocked: "rgba(239,68,68,0.08)",
};

function StatusIcon({ status, size = 16 }: { status: Status; size?: number }) {
  const color = STATUS_COLOR[status];
  if (status === "done")    return <CheckCircle2 size={size} style={{ color }} />;
  if (status === "blocked") return <AlertCircle size={size} style={{ color }} />;
  if (status === "warn")    return <AlertCircle size={size} style={{ color }} />;
  return <Circle size={size} style={{ color }} />;
}

// ── Env var check ─────────────────────────────────────────────────────────────

function envPresent(key: string): boolean {
  const val = (import.meta.env as Record<string, string | undefined>)[key];
  return !!val && val !== "0x0000000000000000000000000000000000000000";
}

// ── Main component ────────────────────────────────────────────────────────────

export default function MainnetPage() {
  const { toast } = useToast();
  const [rpcStatus, setRpcStatus] = useState<"checking" | "live" | "down">("checking");
  const [rpcLatency, setRpcLatency] = useState<number | null>(null);
  const [manualChecks, setManualChecks] = useState<Record<string, boolean>>({});

  // Live RPC check for Arc Mainnet
  useEffect(() => {
    let mounted = true;
    const check = async () => {
      setRpcStatus("checking");
      try {
        const t0 = Date.now();
        const res = await fetch("https://rpc.arc.network", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", method: "eth_chainId", params: [], id: 1 }),
        });
        const data = await res.json();
        const latency = Date.now() - t0;
        if (mounted && data?.result) {
          setRpcStatus("live");
          setRpcLatency(latency);
        } else {
          if (mounted) setRpcStatus("down");
        }
      } catch {
        if (mounted) setRpcStatus("down");
      }
    };
    check();
    return () => { mounted = false; };
  }, []);

  const toggleManual = (id: string) => setManualChecks(p => ({ ...p, [id]: !p[id] }));

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: `${label} copied`, description: "Copied to clipboard." });
  };

  // ── Checklist data ──────────────────────────────────────────────────────────

  const currentChainId = parseInt(import.meta.env.VITE_CHAIN_ID ?? "0");
  const isOnTestnet = currentChainId === 5042002;
  const isOnMainnet = currentChainId === 4564;

  const sections: Section[] = [
    {
      id: "network",
      title: "Network & Infrastructure",
      mono: "{NETWORK}",
      items: [
        {
          id: "rpc_live",
          label: "Arc Mainnet RPC is live",
          detail: rpcStatus === "live"
            ? `https://rpc.arc.network — responding in ${rpcLatency}ms`
            : rpcStatus === "checking"
            ? "Checking https://rpc.arc.network…"
            : "https://rpc.arc.network — not responding. Confirm with Arc team.",
          status: rpcStatus === "live" ? "done" : rpcStatus === "checking" ? "pending" : "blocked",
        },
        {
          id: "chain_id",
          label: "Arc Mainnet chain ID confirmed",
          detail: "Mainnet chain ID is 4564 (0x11D4). Verify with Arc team before deploying.",
          status: manualChecks["chain_id"] ? "done" : "warn",
          action: { label: "Confirm with Arc team", href: "https://arc.network" },
        },
        {
          id: "explorer",
          label: "ArcScan mainnet explorer is live",
          detail: "https://arcscan.app — the production block explorer for Arc Network.",
          status: manualChecks["explorer"] ? "done" : "pending",
          action: { label: "Open ArcScan", href: "https://arcscan.app" },
        },
      ],
    },
    {
      id: "tokens",
      title: "Token Addresses",
      mono: "{TOKENS}",
      items: [
        {
          id: "usdc_addr",
          label: "Arc Mainnet USDC address confirmed",
          detail: "Confirm with Circle and Arc team. Testnet USDC is the native system contract 0x3600…0000 — mainnet address may differ.",
          status: manualChecks["usdc_addr"] ? "done" : "blocked",
          action: { label: "Circle Arc docs", href: "https://developers.circle.com/stablecoins/docs/usdc-on-arc" },
        },
        {
          id: "eurc_addr",
          label: "Arc Mainnet EURC address confirmed",
          detail: "Confirm with Circle. Testnet EURC: 0x89B50855Aa3bE2F677cD6303Cec089B5F319D72a",
          status: manualChecks["eurc_addr"] ? "done" : "blocked",
          action: { label: "Circle EURC docs", href: "https://developers.circle.com/stablecoins/docs/eurc-on-test-networks" },
        },
      ],
    },
    {
      id: "contracts",
      title: "Smart Contract Readiness",
      mono: "{CONTRACTS}",
      items: [
        {
          id: "testnet_deployed",
          label: "Contracts deployed and verified on Arc Testnet",
          detail: [
            "InvoiceRegistry: 0x64D160b7E91e78e52dFc0e8829640E32A919164C",
            "PaymentEscrow v3: 0xAc6F84B255910D95efC4E90D6f1dd5A3e7FCe7e2",
            "InvoiceNFT: 0x6F80056564491425273A6a481EcC5DAea9D57f23",
          ].join(" · "),
          status: "done",
          action: { label: "View on ArcScan", href: "https://testnet.arcscan.app/address/0xAc6F84B255910D95efC4E90D6f1dd5A3e7FCe7e2" },
        },
        {
          id: "audit",
          label: "Security audit completed or acknowledged",
          detail: "Contracts are unaudited. For a production deployment holding real value, a professional audit is strongly recommended. At minimum, review all external call paths and reentrancy guards.",
          status: manualChecks["audit"] ? "warn" : "blocked",
          action: { label: "Mark as acknowledged", href: undefined },
        },
        {
          id: "fee_rate",
          label: "Protocol fee rate finalized",
          detail: "Current rate: 30 bps (0.30%). Changeable post-deploy via setFee(). Max hard-cap is 500 bps (5%). Confirm before deploying.",
          status: manualChecks["fee_rate"] ? "done" : "warn",
        },
        {
          id: "treasury",
          label: "Treasury wallet (feeTo) address set",
          detail: "Currently defaults to deployer address. Update via setFee(newTreasury, currentBps) after deploy if you want fees going to a multisig or separate treasury wallet.",
          status: manualChecks["treasury"] ? "done" : "warn",
        },
        {
          id: "release_delay",
          label: "Release delay reviewed",
          detail: "releaseDelay is 0 (instant settlement). This is correct for the current UX. A non-zero delay would give payers a dispute window.",
          status: "done",
        },
      ],
    },
    {
      id: "env",
      title: "Deployment Environment",
      mono: "{ENV VARS}",
      items: [
        {
          id: "deployer_key",
          label: "DEPLOYER_PRIVATE_KEY is set",
          detail: "Required for the Hardhat deploy script. Set in Replit Secrets — never commit to git.",
          status: manualChecks["deployer_key"] ? "done" : "warn",
          action: { label: "Open Secrets", href: undefined },
        },
        {
          id: "mainnet_rpc_env",
          label: "ARC_MAINNET_RPC_URL is set (optional)",
          detail: "Defaults to https://rpc.arc.network. Override with ARC_MAINNET_RPC_URL if you need a dedicated node.",
          status: "done",
        },
        {
          id: "mainnet_usdc_env",
          label: "ARC_MAINNET_USDC_ADDRESS is set in contracts/.env",
          detail: "Required for deploy script. Set after confirming mainnet USDC address with Circle/Arc team.",
          status: manualChecks["mainnet_usdc_env"] ? "done" : "pending",
          action: { label: "Copy template", copy: "ARC_MAINNET_USDC_ADDRESS=0x..." },
        },
        {
          id: "mainnet_eurc_env",
          label: "ARC_MAINNET_EURC_ADDRESS is set in contracts/.env",
          detail: "Required for deploy script. Set after confirming mainnet EURC address with Circle/Arc team.",
          status: manualChecks["mainnet_eurc_env"] ? "done" : "pending",
          action: { label: "Copy template", copy: "ARC_MAINNET_EURC_ADDRESS=0x..." },
        },
      ],
    },
    {
      id: "deploy",
      title: "Deployment Steps",
      mono: "{DEPLOY}",
      items: [
        {
          id: "compile",
          label: "Contracts compiled",
          detail: "Run: cd contracts && pnpm run compile",
          status: "done",
          action: { label: "Copy command", copy: "cd contracts && pnpm run compile" },
        },
        {
          id: "deploy_mainnet",
          label: "Deploy to Arc Mainnet",
          detail: "Run: cd contracts && pnpm run deploy:arcmainnet — writes addresses to contracts/deployments/arcMainnet.json and arcMainnet.env",
          status: manualChecks["deploy_mainnet"] ? "done" : "pending",
          action: { label: "Copy command", copy: "cd contracts && pnpm run deploy:arcmainnet" },
        },
        {
          id: "verify",
          label: "Verify contracts on ArcScan mainnet",
          detail: "Submit source code to https://arcscan.app for public verification. ArcScan is Blockscout-based — same verification flow as testnet.",
          status: manualChecks["verify"] ? "done" : "pending",
          action: { label: "ArcScan verify docs", href: "https://docs.blockscout.com/for-users/verifying-a-smart-contract" },
        },
        {
          id: "copy_env",
          label: "Copy mainnet .env to frontend",
          detail: "Run: cp contracts/deployments/arcMainnet.env artifacts/arcpay/.env.local — then restart Vite.",
          status: manualChecks["copy_env"] ? "done" : "pending",
          action: { label: "Copy command", copy: "cp contracts/deployments/arcMainnet.env artifacts/arcpay/.env.local" },
        },
        {
          id: "publish",
          label: "Publish app to production URL",
          detail: "Use Replit Deploy to publish ArcPay to a live .replit.app domain with the mainnet env vars.",
          status: isOnMainnet ? "done" : "pending",
        },
      ],
    },
    {
      id: "post",
      title: "Post-deployment",
      mono: "{POST-DEPLOY}",
      items: [
        {
          id: "test_payment",
          label: "Test end-to-end payment on mainnet",
          detail: "Create an invoice, share the pay link, and complete an escrow payment with real USDC. Verify the FeeCollected event appears in the Revenue Tracker.",
          status: manualChecks["test_payment"] ? "done" : "pending",
        },
        {
          id: "remove_testnet_badge",
          label: "Update UI from TESTNET to MAINNET",
          detail: "The TESTNET badge in the nav header updates automatically when VITE_CHAIN_ID=4564 is set in .env.local.",
          status: isOnMainnet ? "done" : "pending",
        },
        {
          id: "arcindex",
          label: "Submit to Arc Ecosystem (ArcIndex)",
          detail: "List ArcPay on ArcIndex.xyz for visibility in the Arc Network app directory.",
          status: manualChecks["arcindex"] ? "done" : "pending",
          action: { label: "ArcIndex submit", href: "https://arcindex.xyz" },
        },
        {
          id: "monitoring",
          label: "Set up fee event monitoring",
          detail: "The Revenue Tracker reads FeeCollected events from ArcScan. Consider setting up ArcScan webhook alerts for real-time notifications.",
          status: manualChecks["monitoring"] ? "done" : "pending",
          action: { label: "ArcScan webhooks", href: "https://arcscan.app" },
        },
      ],
    },
  ];

  // Progress summary
  const allItems = sections.flatMap(s => s.items);
  const doneCount = allItems.filter(i => {
    const s = manualChecks[i.id] && i.status !== "done" ? "done" : i.status;
    return s === "done" || (manualChecks[i.id] && i.status !== "blocked");
  }).length;
  const totalCount = allItems.length;
  const progressPct = Math.round((doneCount / totalCount) * 100);

  const sectionProgress = (section: Section) => {
    const items = section.items;
    const done = items.filter(i => {
      if (i.status === "done") return true;
      if (manualChecks[i.id]) return true;
      return false;
    }).length;
    return { done, total: items.length };
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28, maxWidth: 900 }}>

      {/* Header */}
      <div>
        <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 11, letterSpacing: "0.15em", fontWeight: 700, marginBottom: 8 }}>
          {"{MAINNET READINESS}"}
        </div>
        <h1 style={{ fontSize: 32, fontWeight: 600, color: "var(--arc-white)", margin: "0 0 6px", letterSpacing: "-0.02em" }}>
          Arc Mainnet Deployment
        </h1>
        <p style={{ color: "var(--arc-muted)", fontSize: 14, margin: 0 }}>
          Step-by-step checklist to go live on Arc Network Mainnet (chain ID 4564).
          Check items off as you complete them.
        </p>
      </div>

      {/* Progress banner */}
      <div style={{
        background: "var(--arc-card)", border: "1px solid var(--arc-border)",
        borderRadius: 12, padding: "20px 24px",
        backgroundImage: "radial-gradient(ellipse at top right, rgba(0,212,200,0.05), transparent 60%)",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div>
            <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 10, letterSpacing: "0.1em", fontWeight: 700, marginBottom: 4 }}>{"{OVERALL PROGRESS}"}</div>
            <div style={{ color: "var(--arc-white)", fontSize: 22, fontWeight: 700, fontFamily: "'Space Mono', monospace" }}>
              {doneCount} / {totalCount} <span style={{ fontSize: 13, color: "var(--arc-muted)", fontWeight: 400 }}>items complete</span>
            </div>
          </div>
          <div style={{ fontSize: 36, fontWeight: 800, fontFamily: "'Space Mono', monospace", color: progressPct >= 80 ? "var(--arc-teal)" : progressPct >= 40 ? "var(--arc-gold)" : "var(--arc-muted)" }}>
            {progressPct}%
          </div>
        </div>
        <div style={{ height: 6, borderRadius: 3, background: "var(--arc-navy-2)" }}>
          <div style={{
            height: "100%", borderRadius: 3, transition: "width 0.4s ease",
            background: progressPct >= 80 ? "var(--arc-teal)" : progressPct >= 40 ? "var(--arc-gold)" : "var(--arc-danger)",
            width: `${progressPct}%`,
          }} />
        </div>
        <div style={{ display: "flex", gap: 24, marginTop: 14, flexWrap: "wrap" }}>
          {[
            { label: "Arc RPC", status: rpcStatus === "live" ? "done" : rpcStatus === "checking" ? "pending" : "blocked" as Status, detail: rpcStatus === "live" ? `Live · ${rpcLatency}ms` : rpcStatus === "checking" ? "Checking…" : "Down" },
            { label: "Current Network", status: (isOnMainnet ? "done" : "warn") as Status, detail: isOnMainnet ? "Arc Mainnet" : isOnTestnet ? "Arc Testnet" : `Chain ${currentChainId}` },
            { label: "Testnet Contracts", status: "done" as Status, detail: "Deployed + Verified" },
            { label: "Contracts Audited", status: "blocked" as Status, detail: "Not yet" },
          ].map(({ label, status, detail }) => (
            <div key={label} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <StatusIcon status={status} size={13} />
              <span style={{ fontSize: 12, color: "var(--arc-muted)" }}>{label}:</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: STATUS_COLOR[status], fontFamily: "'Space Mono', monospace" }}>{detail}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Quick commands */}
      <div style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 12, padding: 20 }}>
        <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 10, letterSpacing: "0.1em", fontWeight: 700, marginBottom: 14 }}>{"{DEPLOY COMMANDS}"}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[
            { label: "Compile contracts", cmd: "cd contracts && pnpm run compile" },
            { label: "Deploy to Arc Mainnet", cmd: "cd contracts && pnpm run deploy:arcmainnet" },
            { label: "Copy env to frontend", cmd: "cp contracts/deployments/arcMainnet.env artifacts/arcpay/.env.local" },
          ].map(({ label, cmd }) => (
            <div key={cmd} style={{ display: "flex", alignItems: "center", gap: 12, background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)", borderRadius: 8, padding: "10px 14px" }}>
              <Terminal size={13} style={{ color: "var(--arc-teal)", flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 10, color: "var(--arc-muted-2)", marginBottom: 2 }}>{label}</div>
                <code style={{ fontSize: 12, fontFamily: "'Space Mono', monospace", color: "var(--arc-white)" }}>{cmd}</code>
              </div>
              <button onClick={() => handleCopy(cmd, label)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--arc-muted-2)", padding: 4, flexShrink: 0 }}
                onMouseEnter={e => { e.currentTarget.style.color = "var(--arc-teal)"; }}
                onMouseLeave={e => { e.currentTarget.style.color = "var(--arc-muted-2)"; }}>
                <Copy size={13} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Checklist sections */}
      {sections.map(section => {
        const prog = sectionProgress(section);
        return (
          <div key={section.id} style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 12, overflow: "hidden" }}>
            {/* Section header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", borderBottom: "1px solid var(--arc-border)" }}>
              <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 10, letterSpacing: "0.1em", fontWeight: 700 }}>{section.mono}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ fontSize: 11, fontFamily: "'Space Mono', monospace", color: prog.done === prog.total ? "var(--arc-teal)" : "var(--arc-muted)" }}>
                  {prog.done}/{prog.total}
                </div>
                <div style={{ width: 48, height: 4, borderRadius: 2, background: "var(--arc-navy-2)" }}>
                  <div style={{ height: "100%", borderRadius: 2, background: "var(--arc-teal)", width: `${(prog.done / prog.total) * 100}%`, transition: "width 0.3s" }} />
                </div>
              </div>
            </div>

            {/* Items */}
            <div>
              {section.items.map((item, idx) => {
                const effectiveStatus: Status = item.status === "done" ? "done"
                  : manualChecks[item.id] ? "done"
                  : item.status;
                const isClickable = item.status !== "done";

                return (
                  <div key={item.id} style={{
                    display: "flex", gap: 14, padding: "16px 20px",
                    borderBottom: idx < section.items.length - 1 ? "1px solid var(--arc-border)" : "none",
                    background: effectiveStatus === "done" ? STATUS_BG["done"] : "transparent",
                    transition: "background 0.2s",
                  }}>
                    {/* Checkbox */}
                    <button
                      onClick={() => isClickable && toggleManual(item.id)}
                      disabled={!isClickable}
                      style={{
                        background: "transparent", border: "none", cursor: isClickable ? "pointer" : "default",
                        padding: 2, flexShrink: 0, marginTop: 1,
                      }}
                    >
                      <StatusIcon status={effectiveStatus} size={16} />
                    </button>

                    {/* Content */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        fontSize: 13, fontWeight: 600,
                        color: effectiveStatus === "done" ? "var(--arc-muted)" : "var(--arc-white)",
                        textDecoration: effectiveStatus === "done" ? "line-through" : "none",
                        marginBottom: 4,
                      }}>
                        {item.label}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--arc-muted-2)", lineHeight: 1.55 }}>
                        {item.detail}
                      </div>
                      {item.action && (
                        <div style={{ marginTop: 8 }}>
                          {item.action.href ? (
                            <a
                              href={item.action.href}
                              target="_blank"
                              rel="noreferrer"
                              style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, color: "var(--arc-teal)", textDecoration: "none", fontWeight: 500 }}
                            >
                              {item.action.label} <ExternalLink size={10} />
                            </a>
                          ) : item.action.copy ? (
                            <button
                              onClick={() => handleCopy(item.action!.copy!, item.label)}
                              style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, color: "var(--arc-teal)", background: "transparent", border: "none", cursor: "pointer", padding: 0, fontWeight: 500, fontFamily: "'Space Grotesk', system-ui, sans-serif" }}
                            >
                              <Copy size={10} /> {item.action.label}
                            </button>
                          ) : (
                            <button
                              onClick={() => toggleManual(item.id)}
                              style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, color: "var(--arc-gold)", background: "transparent", border: "none", cursor: "pointer", padding: 0, fontWeight: 500, fontFamily: "'Space Grotesk', system-ui, sans-serif" }}
                            >
                              {item.action.label} →
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Status badge */}
                    <div style={{
                      flexShrink: 0, fontSize: 9, fontFamily: "'Space Mono', monospace",
                      fontWeight: 700, letterSpacing: "0.06em",
                      color: STATUS_COLOR[effectiveStatus],
                      background: STATUS_BG[effectiveStatus],
                      border: `1px solid color-mix(in srgb, ${STATUS_COLOR[effectiveStatus]} 25%, transparent)`,
                      padding: "3px 8px", borderRadius: 99, textTransform: "uppercase",
                      alignSelf: "flex-start",
                    }}>
                      {effectiveStatus}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Reference cards */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
        {[
          { icon: <Globe2 size={16} />, label: "Arc Mainnet RPC", value: "rpc.arc.network", sub: "Chain ID: 4564 · 0x11D4" },
          { icon: <Shield size={16} />, label: "Protocol Fee", value: "0.30% (30 bps)", sub: "Max: 5% · Owner can adjust" },
          { icon: <Zap size={16} />, label: "Avg Block Time", value: "~0.5s", sub: "Sub-second finality on Arc" },
        ].map(({ icon, label, value, sub }) => (
          <div key={label} style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 10, padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 10, color: "var(--arc-teal)" }}>{icon}<span style={{ fontSize: 11, color: "var(--arc-muted)", fontWeight: 500 }}>{label}</span></div>
            <div style={{ fontSize: 15, fontWeight: 700, fontFamily: "'Space Mono', monospace", color: "var(--arc-white)", marginBottom: 3 }}>{value}</div>
            <div style={{ fontSize: 11, color: "var(--arc-muted-2)" }}>{sub}</div>
          </div>
        ))}
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }`}</style>
    </div>
  );
}
