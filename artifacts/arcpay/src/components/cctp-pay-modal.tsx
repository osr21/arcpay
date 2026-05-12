/**
 * CctpPayModal — Cross-chain payment via Circle CCTP
 * Shows supported source chains and links to the Circle Bridge UI
 * pre-filled for the correct amount and destination (Arc Testnet).
 * Also supports direct wallet pay from supported chains via CCTP docs link.
 */
import { useState } from "react";
import { X, ExternalLink, ArrowRight, Info } from "lucide-react";

interface Props {
  invoiceId: number;
  amount: string;
  currency: "USDC" | "EURC";
  onClose: () => void;
}

const CHAINS = [
  { id: "ethereum", name: "Ethereum", logo: "Ξ", color: "#627EEA", chainId: 1, cctpDomain: 0 },
  { id: "sepolia",  name: "Sepolia Testnet", logo: "Ξ", color: "#7B8CDE", chainId: 11155111, cctpDomain: 0 },
  { id: "base",     name: "Base", logo: "🔵", color: "#0052FF", chainId: 8453, cctpDomain: 6 },
  { id: "polygon",  name: "Polygon", logo: "⬡", color: "#8247E5", chainId: 137, cctpDomain: 7 },
  { id: "avalanche",name: "Avalanche", logo: "▲", color: "#E84142", chainId: 43114, cctpDomain: 1 },
  { id: "arbitrum", name: "Arbitrum One", logo: "✦", color: "#12AAFF", chainId: 42161, cctpDomain: 3 },
];

const ARC_CCTP_DOMAIN = 9; // Arc Network CCTP domain (check docs.arc.network for final value)

export function CctpPayModal({ invoiceId, amount, currency, onClose }: Props) {
  const [selected, setSelected] = useState<string | null>(null);

  const selectedChain = CHAINS.find(c => c.id === selected);

  // Circle Bridge deep-link (pre-fills source chain + USDC amount for Arc destination)
  const bridgeUrl = selectedChain
    ? `https://www.circle.com/en/cross-chain-transfer-protocol?sourceChain=${selectedChain.chainId}&destChain=5042002&token=${currency}&amount=${amount}`
    : null;

  const cctpDocsUrl = "https://developers.circle.com/stablecoins/docs/cctp-getting-started";

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 1000,
      display: "flex", alignItems: "center", justifyContent: "center",
      background: "rgba(0,0,0,0.7)", backdropFilter: "blur(6px)",
    }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>

      <div style={{
        background: "var(--arc-card)", border: "1px solid var(--arc-border)",
        borderRadius: 16, padding: 28, width: 460, maxWidth: "calc(100vw - 32px)",
        boxShadow: "0 32px 80px rgba(0,0,0,0.6)",
      }}>

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div>
            <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 10, letterSpacing: "0.12em", fontWeight: 700, marginBottom: 4 }}>{"{CROSS-CHAIN}"}</div>
            <h2 style={{ color: "var(--arc-white)", fontSize: 18, fontWeight: 700, margin: 0 }}>Pay from another chain</h2>
          </div>
          <button onClick={onClose} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--arc-muted)", padding: 4 }}>
            <X size={18} />
          </button>
        </div>

        {/* Info banner */}
        <div style={{ display: "flex", gap: 10, background: "rgba(0,212,200,0.06)", border: "1px solid rgba(0,212,200,0.15)", borderRadius: 10, padding: "10px 14px", marginBottom: 20 }}>
          <Info size={15} style={{ color: "var(--arc-teal)", flexShrink: 0, marginTop: 1 }} />
          <p style={{ margin: 0, fontSize: 12, color: "var(--arc-muted)", lineHeight: 1.6 }}>
            ArcPay uses <strong style={{ color: "var(--arc-white)" }}>Circle CCTP</strong> to accept {currency} from any supported chain.
            Bridge your {currency} to Arc Testnet first, then return to pay.
            Arc's native {currency} settles instantly with sub-second finality.
          </p>
        </div>

        {/* Amount summary */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)", borderRadius: 10, padding: "12px 16px", marginBottom: 20 }}>
          <span style={{ color: "var(--arc-muted)", fontSize: 13 }}>You need on Arc Testnet</span>
          <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 16, fontWeight: 700, color: "var(--arc-teal)" }}>
            {parseFloat(amount).toLocaleString("en-US", { minimumFractionDigits: 2 })} {currency}
          </span>
        </div>

        {/* Chain selection */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 12, color: "var(--arc-muted)", marginBottom: 10 }}>1. Select your source chain</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            {CHAINS.map(chain => (
              <button
                key={chain.id}
                onClick={() => setSelected(selected === chain.id ? null : chain.id)}
                style={{
                  background: selected === chain.id ? `color-mix(in srgb, ${chain.color} 15%, var(--arc-navy-2))` : "var(--arc-navy-2)",
                  border: `1px solid ${selected === chain.id ? chain.color : "var(--arc-border)"}`,
                  borderRadius: 8, padding: "9px 8px", cursor: "pointer",
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                  transition: "all 0.15s",
                }}
              >
                <span style={{ fontSize: 16 }}>{chain.logo}</span>
                <span style={{ fontSize: 10, color: selected === chain.id ? "var(--arc-white)" : "var(--arc-muted)", fontWeight: selected === chain.id ? 600 : 400, textAlign: "center", lineHeight: 1.3 }}>{chain.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Step 2 */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 12, color: "var(--arc-muted)", marginBottom: 10 }}>2. Bridge {currency} to Arc Testnet via Circle</div>
          <a
            href={bridgeUrl ?? cctpDocsUrl}
            target="_blank"
            rel="noreferrer"
            style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              background: selected ? "var(--arc-teal)" : "rgba(0,212,200,0.12)",
              border: `1px solid ${selected ? "transparent" : "rgba(0,212,200,0.2)"}`,
              color: selected ? "var(--arc-navy)" : "var(--arc-teal)",
              padding: "12px 16px", borderRadius: 10, fontSize: 13, fontWeight: 700,
              textDecoration: "none", cursor: "pointer", transition: "all 0.15s",
              opacity: 1,
            }}
          >
            <span>{selected ? `Bridge from ${selectedChain?.name} → Arc Testnet` : "Open Circle Bridge"}</span>
            <ExternalLink size={15} />
          </a>
        </div>

        {/* Step 3 */}
        <div style={{ display: "flex", gap: 10, background: "rgba(201,168,76,0.06)", border: "1px solid rgba(201,168,76,0.15)", borderRadius: 10, padding: "10px 14px", marginBottom: 20 }}>
          <span style={{ color: "var(--arc-gold)", fontSize: 12, fontFamily: "'Space Mono', monospace", fontWeight: 700, flexShrink: 0 }}>3.</span>
          <p style={{ margin: 0, fontSize: 12, color: "var(--arc-muted)", lineHeight: 1.6 }}>
            Once bridged, return to this page, switch MetaMask to <strong style={{ color: "var(--arc-white)" }}>Arc Testnet</strong>, and complete the escrow payment normally.
          </p>
        </div>

        {/* Footer links */}
        <div style={{ display: "flex", justifyContent: "center", gap: 16 }}>
          <a href={cctpDocsUrl} target="_blank" rel="noreferrer" style={{ color: "var(--arc-muted-2)", fontSize: 11, textDecoration: "none", display: "flex", alignItems: "center", gap: 4 }}>
            CCTP Docs <ArrowRight size={11} />
          </a>
          <a href="https://faucet.circle.com" target="_blank" rel="noreferrer" style={{ color: "var(--arc-muted-2)", fontSize: 11, textDecoration: "none", display: "flex", alignItems: "center", gap: 4 }}>
            Arc Faucet <ArrowRight size={11} />
          </a>
          <a href="https://docs.arc.network/app-kit/bridge" target="_blank" rel="noreferrer" style={{ color: "var(--arc-muted-2)", fontSize: 11, textDecoration: "none", display: "flex", alignItems: "center", gap: 4 }}>
            Arc Bridge Docs <ArrowRight size={11} />
          </a>
        </div>
      </div>
    </div>
  );
}
