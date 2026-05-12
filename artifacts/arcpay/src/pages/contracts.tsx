import { useListContracts } from "@workspace/api-client-react";
import { truncateAddress } from "@/lib/utils";
import { Copy, ExternalLink, Code2, Database, Cpu } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ContractsPage() {
  const { data: contracts, isLoading } = useListContracts();
  const { toast } = useToast();

  const handleCopy = (text: string, label = "Address") => {
    navigator.clipboard.writeText(text);
    toast({ title: `${label} copied`, description: "Copied to clipboard." });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>

      {/* Header */}
      <div>
        <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 11, letterSpacing: "0.15em", fontWeight: 700, marginBottom: 8 }}>
          {"{PROTOCOL}"}
        </div>
        <h1 style={{ fontSize: 34, fontWeight: 600, color: "var(--arc-white)", margin: "0 0 6px", letterSpacing: "-0.02em" }}>Smart Contracts</h1>
        <p style={{ color: "var(--arc-muted)", fontSize: 14, margin: 0, maxWidth: 600 }}>
          Registry of core ArcPay protocol contracts deployed on the Arc Network. Use these addresses to interact with the protocol programmatically.
        </p>
      </div>

      {/* Contract cards */}
      {isLoading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 20 }}>
          {[1,2,3].map(i => (
            <div key={i} style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 12, height: 220 }} />
          ))}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 20 }}>
          {contracts?.map((contract) => (
            <div
              key={contract.address}
              style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 12, padding: 24, display: "flex", flexDirection: "column", gap: 18, transition: "border-color 0.2s" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--arc-teal-dim)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--arc-border)"; }}
            >
              {/* Card header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: "var(--arc-teal-dim)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--arc-teal)" }}>
                  <Database size={20} />
                </div>
                <span style={{
                  fontSize: 10, fontFamily: "'Space Mono', monospace", color: "var(--arc-muted)",
                  background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)",
                  padding: "3px 8px", borderRadius: 4, letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 600,
                }}>
                  {contract.network}
                </span>
              </div>

              {/* Name + description */}
              <div>
                <div style={{ color: "var(--arc-white)", fontSize: 16, fontWeight: 600, marginBottom: 6 }}>{contract.name}</div>
                <div style={{ color: "var(--arc-muted)", fontSize: 13, lineHeight: 1.5 }}>{contract.description}</div>
              </div>

              {/* Address */}
              <div style={{ background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)", borderRadius: 8, padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: 9, fontFamily: "'Space Mono', monospace", color: "var(--arc-muted-2)", letterSpacing: "0.08em", fontWeight: 600, textTransform: "uppercase", marginBottom: 4 }}>Contract Address</div>
                  <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 12, color: "var(--arc-white)" }}>{truncateAddress(contract.address)}</div>
                </div>
                <button
                  onClick={() => handleCopy(contract.address)}
                  title="Copy address"
                  style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--arc-muted)", padding: 6, borderRadius: 6, transition: "color 0.15s" }}
                  onMouseEnter={e => { e.currentTarget.style.color = "var(--arc-teal)"; }}
                  onMouseLeave={e => { e.currentTarget.style.color = "var(--arc-muted)"; }}
                >
                  <Copy size={15} />
                </button>
              </div>

              {/* Actions */}
              <div style={{ display: "flex", gap: 10, marginTop: "auto" }}>
                {contract.explorerUrl && (
                  <a
                    href={contract.explorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, border: "1px solid var(--arc-border)", borderRadius: 8, padding: "9px", fontSize: 13, fontWeight: 500, color: "var(--arc-muted)", textDecoration: "none", transition: "all 0.15s" }}
                    onMouseEnter={e => { e.currentTarget.style.color = "var(--arc-white)"; e.currentTarget.style.borderColor = "var(--arc-muted-2)"; }}
                    onMouseLeave={e => { e.currentTarget.style.color = "var(--arc-muted)"; e.currentTarget.style.borderColor = "var(--arc-border)"; }}
                  >
                    <ExternalLink size={14} /> Explorer
                  </a>
                )}
                <button
                  onClick={() => handleCopy(contract.abi, "ABI")}
                  style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)", borderRadius: 8, padding: "9px", fontSize: 13, fontWeight: 500, color: "var(--arc-muted)", cursor: "pointer", transition: "all 0.15s" }}
                  onMouseEnter={e => { e.currentTarget.style.color = "var(--arc-white)"; e.currentTarget.style.borderColor = "var(--arc-muted-2)"; }}
                  onMouseLeave={e => { e.currentTarget.style.color = "var(--arc-muted)"; e.currentTarget.style.borderColor = "var(--arc-border)"; }}
                >
                  <Code2 size={14} /> Copy ABI
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Build on ArcPay CTA */}
      <div style={{
        background: "var(--arc-card)", border: "1px solid var(--arc-teal-dim)",
        borderRadius: 12, padding: "28px 32px",
        display: "flex", flexDirection: "column", gap: 16,
        backgroundImage: "radial-gradient(ellipse at top right, rgba(0,212,200,0.06), transparent 60%)",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <Cpu size={18} style={{ color: "var(--arc-teal)" }} />
              <h3 style={{ color: "var(--arc-white)", fontSize: 18, fontWeight: 600, margin: 0 }}>Build on ArcPay</h3>
            </div>
            <p style={{ color: "var(--arc-muted)", fontSize: 13, margin: 0, maxWidth: 520 }}>
              Integrate cross-border settlement into your app using the ArcPay escrow contracts and SDK. Sub-second finality, $0.01/tx fees.
            </p>
          </div>
          <a
            href="https://arc.network/docs"
            target="_blank"
            rel="noreferrer"
            style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              background: "var(--arc-teal)", color: "var(--arc-navy)",
              padding: "10px 20px", borderRadius: 8, fontSize: 13, fontWeight: 600,
              textDecoration: "none", boxShadow: "0 0 16px rgba(0,212,200,0.2)", flexShrink: 0,
            }}
          >
            Read Documentation <ExternalLink size={13} />
          </a>
        </div>

        {/* Quick stats */}
        <div style={{ display: "flex", gap: 24, paddingTop: 16, borderTop: "1px solid var(--arc-border)" }}>
          {[
            ["Chain ID", "5042002"],
            ["Block Time", "~0.5s"],
            ["Avg Fee", "$0.01"],
            ["Explorer", "testnet.arcscan.app"],
          ].map(([k, v]) => (
            <div key={k}>
              <div style={{ fontSize: 11, color: "var(--arc-muted-2)", marginBottom: 3 }}>{k}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--arc-white)", fontFamily: "'Space Mono', monospace" }}>{v}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
