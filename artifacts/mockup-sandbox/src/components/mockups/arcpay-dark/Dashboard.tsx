import React from "react";
import { AppLayout } from "./_shared/AppLayout";
import "./_shared/_group.css";

// Decorative Arc SVG Background
const ArcBackground = () => (
  <svg
    style={{
      position: "absolute",
      top: -100,
      right: -100,
      width: 800,
      height: 800,
      pointerEvents: "none",
      opacity: 0.03,
      zIndex: 0,
    }}
    viewBox="0 0 800 800"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M800 400C800 620.914 620.914 800 400 800C179.086 800 0 620.914 0 400C0 179.086 179.086 0 400 0"
      stroke="white"
      strokeWidth="2"
      strokeDasharray="4 12"
    />
    <path
      d="M700 400C700 565.685 565.685 700 400 700C234.315 700 100 565.685 100 400"
      stroke="var(--arc-teal)"
      strokeWidth="1"
      strokeOpacity="0.5"
    />
    <path
      d="M600 400C600 510.457 510.457 600 400 600C289.543 600 200 510.457 200 400"
      stroke="white"
      strokeWidth="1"
    />
  </svg>
);

const STATS = [
  {
    label: "Total Invoiced",
    value: "$124,850",
    currency: "USDC",
    change: "+12.5%",
    trend: "up",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
        <polyline points="14 2 14 8 20 8"></polyline>
        <line x1="12" y1="18" x2="12" y2="12"></line>
        <line x1="9" y1="15" x2="15" y2="15"></line>
      </svg>
    )
  },
  {
    label: "Amount Received",
    value: "$98,400",
    currency: "USDC",
    change: "+8.2%",
    trend: "up",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
        <polyline points="22 4 12 14.01 9 11.01"></polyline>
      </svg>
    )
  },
  {
    label: "Pending",
    value: "$26,450",
    currency: "USDC",
    change: "-2.4%",
    trend: "down",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <polyline points="12 6 12 12 16 14"></polyline>
      </svg>
    )
  },
  {
    label: "Total Invoices",
    value: "47",
    currency: "",
    change: "+5.0%",
    trend: "up",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
      </svg>
    )
  }
];

const ACTIVITY = [
  { id: 1, type: "Invoice Created", hash: "0x7a2...9b4", amount: "$5,000", wallet: "0x8F3...A21", time: "2 mins ago", status: "Pending", statusColor: "var(--arc-teal)" },
  { id: 2, type: "Payment Received", hash: "0x3f1...2c8", amount: "$1,200", wallet: "0x4B9...C32", time: "1 hour ago", status: "Confirmed", statusColor: "var(--arc-success)" },
  { id: 3, type: "Escrow Funded", hash: "0x9d4...1e5", amount: "$8,500", wallet: "0x1E5...7A2", time: "3 hours ago", status: "Locked", statusColor: "var(--arc-warning)" },
  { id: 4, type: "Invoice Created", hash: "0x2c8...4a1", amount: "$3,450", wallet: "0x9D4...1E5", time: "5 hours ago", status: "Pending", statusColor: "var(--arc-teal)" },
  { id: 5, type: "Payment Received", hash: "0x1e5...7a2", amount: "$12,000", wallet: "0x3F1...2C8", time: "1 day ago", status: "Confirmed", statusColor: "var(--arc-success)" },
  { id: 6, type: "Escrow Released", hash: "0x4a1...3f1", amount: "$2,500", wallet: "0x2C8...4A1", time: "2 days ago", status: "Completed", statusColor: "var(--arc-muted)" },
];

export function Dashboard() {
  return (
    <AppLayout activeNav="Dashboard">
      <div style={{ position: "relative", minHeight: "100%", padding: "40px 32px", overflow: "hidden" }}>
        <ArcBackground />
        
        <div style={{ position: "relative", zIndex: 1, maxWidth: 1200, margin: "0 auto", display: "flex", flexDirection: "column", gap: 32 }}>
          
          {/* Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ 
                fontFamily: "var(--arc-font-mono)", 
                color: "var(--arc-gold)", 
                fontSize: 12, 
                letterSpacing: "0.15em",
                fontWeight: 700 
              }}>
                {"{OVERVIEW}"}
              </div>
              <h1 style={{ 
                fontSize: 36, 
                fontWeight: 600, 
                color: "var(--arc-white)", 
                margin: 0,
                letterSpacing: "-0.02em" 
              }}>
                Dashboard
              </h1>
              <p style={{ 
                color: "var(--arc-muted)", 
                fontSize: 15, 
                margin: 0 
              }}>
                Overview of your Arc Testnet activity and invoices.
              </p>
            </div>
            
            <button style={{
              background: "var(--arc-teal)",
              color: "var(--arc-navy)",
              border: "none",
              padding: "12px 24px",
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 600,
              fontFamily: "var(--arc-font-sans)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 8,
              boxShadow: "0 0 20px var(--arc-teal-glow)",
              transition: "all 0.2s ease"
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Create Invoice
            </button>
          </div>

          {/* Stats Row */}
          <div style={{ 
            display: "grid", 
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", 
            gap: 20 
          }}>
            {STATS.map((stat, idx) => (
              <div key={idx} style={{
                background: "var(--arc-card)",
                border: "1px solid var(--arc-border)",
                borderRadius: 12,
                padding: 24,
                display: "flex",
                flexDirection: "column",
                gap: 16,
                transition: "background 0.2s, border-color 0.2s",
                cursor: "default"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "var(--arc-card-hover)";
                e.currentTarget.style.borderColor = "var(--arc-teal-dim)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "var(--arc-card)";
                e.currentTarget.style.borderColor = "var(--arc-border)";
              }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ 
                    color: "var(--arc-teal)", 
                    background: "var(--arc-teal-dim)",
                    padding: 10,
                    borderRadius: 8,
                    display: "flex"
                  }}>
                    {stat.icon}
                  </div>
                  <div style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    fontSize: 12,
                    fontWeight: 600,
                    color: stat.trend === "up" ? "var(--arc-success)" : "var(--arc-muted)",
                    background: stat.trend === "up" ? "rgba(34, 197, 94, 0.1)" : "rgba(122, 155, 190, 0.1)",
                    padding: "4px 8px",
                    borderRadius: 12
                  }}>
                    {stat.change}
                  </div>
                </div>
                <div>
                  <div style={{ color: "var(--arc-muted)", fontSize: 13, marginBottom: 4, fontWeight: 500 }}>
                    {stat.label}
                  </div>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                    <span style={{ color: "var(--arc-white)", fontSize: 28, fontWeight: 700, letterSpacing: "-0.02em" }}>
                      {stat.value}
                    </span>
                    {stat.currency && (
                      <span style={{ color: "var(--arc-muted-2)", fontSize: 14, fontWeight: 500 }}>
                        {stat.currency}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 2-Column Layout */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 24, alignItems: "start" }}>
            
            {/* Left Col: Activity Feed */}
            <div style={{
              background: "var(--arc-card)",
              border: "1px solid var(--arc-border)",
              borderRadius: 12,
              padding: "24px 0",
              display: "flex",
              flexDirection: "column",
              gap: 16
            }}>
              <div style={{ padding: "0 24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ color: "var(--arc-white)", fontSize: 18, fontWeight: 600, margin: 0 }}>Recent Activity</h2>
                <button style={{ 
                  background: "transparent", 
                  border: "none", 
                  color: "var(--arc-teal)", 
                  fontSize: 13, 
                  fontWeight: 500,
                  cursor: "pointer"
                }}>
                  View All
                </button>
              </div>
              
              <div style={{ display: "flex", flexDirection: "column" }}>
                {ACTIVITY.map((item, idx) => (
                  <div key={item.id} style={{
                    display: "grid",
                    gridTemplateColumns: "1fr auto",
                    alignItems: "center",
                    padding: "16px 24px",
                    borderTop: "1px solid var(--arc-border)",
                    gap: 16
                  }}>
                    <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                      <div style={{ 
                        width: 40, height: 40, borderRadius: 20, 
                        background: "var(--arc-navy-2)", border: "1px solid var(--arc-border)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        color: "var(--arc-muted)"
                      }}>
                        {item.type.includes("Invoice") ? (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                        ) : item.type.includes("Payment") ? (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
                        ) : (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                        )}
                      </div>
                      <div>
                        <div style={{ color: "var(--arc-white)", fontSize: 14, fontWeight: 500, marginBottom: 4 }}>
                          {item.type} <span style={{ color: "var(--arc-muted)", fontWeight: 400 }}>for</span> {item.amount}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 13, fontFamily: "var(--arc-font-mono)" }}>
                          <span style={{ color: "var(--arc-muted-2)" }}>Tx: {item.hash}</span>
                          <span style={{ width: 4, height: 4, borderRadius: 2, background: "var(--arc-border)" }} />
                          <span style={{ color: "var(--arc-muted)" }}>{item.wallet}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                      <div style={{ 
                        color: item.statusColor, 
                        background: `color-mix(in srgb, ${item.statusColor} 15%, transparent)`,
                        border: `1px solid color-mix(in srgb, ${item.statusColor} 30%, transparent)`,
                        padding: "2px 8px", 
                        borderRadius: 12, 
                        fontSize: 11, 
                        fontWeight: 600,
                        letterSpacing: "0.05em",
                        textTransform: "uppercase"
                      }}>
                        {item.status}
                      </div>
                      <span style={{ color: "var(--arc-muted-2)", fontSize: 12 }}>{item.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Col: Sidebar */}
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              
              {/* Network Status */}
              <div style={{
                background: "var(--arc-card)",
                border: "1px solid var(--arc-border)",
                borderRadius: 12,
                padding: 20,
                display: "flex",
                flexDirection: "column",
                gap: 16
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ 
                    fontFamily: "var(--arc-font-mono)", 
                    color: "var(--arc-gold)", 
                    fontSize: 11, 
                    letterSpacing: "0.1em",
                    fontWeight: 700 
                  }}>
                    {"{NETWORK}"}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{ position: "relative", width: 8, height: 8 }}>
                      <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "var(--arc-teal)", opacity: 0.4, animation: "pulse 2s infinite" }} />
                      <div style={{ position: "absolute", inset: 1, borderRadius: "50%", background: "var(--arc-teal)" }} />
                    </div>
                    <span style={{ color: "var(--arc-teal)", fontSize: 12, fontWeight: 600 }}>Live</span>
                  </div>
                </div>
                
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "var(--arc-muted)", fontSize: 13 }}>Network</span>
                    <span style={{ color: "var(--arc-white)", fontSize: 13, fontWeight: 500 }}>Arc Testnet</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "var(--arc-muted)", fontSize: 13 }}>Block Height</span>
                    <span style={{ color: "var(--arc-white)", fontSize: 13, fontFamily: "var(--arc-font-mono)" }}>8,204,553</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "var(--arc-muted)", fontSize: 13 }}>Avg Confirm</span>
                    <span style={{ color: "var(--arc-white)", fontSize: 13, fontFamily: "var(--arc-font-mono)" }}>0.54s</span>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div style={{
                background: "var(--arc-card)",
                border: "1px solid var(--arc-border)",
                borderRadius: 12,
                padding: 20,
                display: "flex",
                flexDirection: "column",
                gap: 12
              }}>
                <div style={{ 
                    fontFamily: "var(--arc-font-mono)", 
                    color: "var(--arc-gold)", 
                    fontSize: 11, 
                    letterSpacing: "0.1em",
                    fontWeight: 700,
                    marginBottom: 4
                  }}>
                  {"{ACTIONS}"}
                </div>
                {[
                  { label: "View Contracts", icon: "◎" },
                  { label: "Fund Escrow", icon: "↓" },
                  { label: "Generate Report", icon: "≡" },
                ].map((action, idx) => (
                  <button key={idx} style={{
                    background: "var(--arc-navy-2)",
                    border: "1px solid var(--arc-border)",
                    borderRadius: 8,
                    padding: "12px 16px",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    color: "var(--arc-white)",
                    fontSize: 14,
                    fontWeight: 500,
                    cursor: "pointer",
                    transition: "all 0.2s"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "var(--arc-card-hover)";
                    e.currentTarget.style.borderColor = "var(--arc-muted-2)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "var(--arc-navy-2)";
                    e.currentTarget.style.borderColor = "var(--arc-border)";
                  }}
                  >
                    <span style={{ color: "var(--arc-muted)", fontFamily: "var(--arc-font-mono)", fontSize: 16 }}>{action.icon}</span>
                    {action.label}
                  </button>
                ))}
              </div>

            </div>
          </div>
          
        </div>
      </div>
      
      <style>{`
        @keyframes pulse {
          0% { transform: scale(1); opacity: 0.8; }
          50% { transform: scale(2); opacity: 0; }
          100% { transform: scale(1); opacity: 0; }
        }
      `}</style>
    </AppLayout>
  );
}
