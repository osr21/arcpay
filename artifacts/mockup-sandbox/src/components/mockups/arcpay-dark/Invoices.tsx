import React, { useState } from "react";
import { AppLayout } from "./_shared/AppLayout";
import "./_shared/_group.css";

const INVOICES = [
  { id: "INV-2026-084", recipient: "Nexus Corp", amount: "48,500.00", currency: "USDC", status: "Paid", dueDate: "Oct 12, 2026" },
  { id: "INV-2026-083", recipient: "Kyoto Dynamics", amount: "12,200.00", currency: "EURC", status: "Pending", dueDate: "Oct 15, 2026" },
  { id: "INV-2026-082", recipient: "Frontier Labs", amount: "5,400.00", currency: "USDC", status: "Paid", dueDate: "Oct 01, 2026" },
  { id: "INV-2026-081", recipient: "Starlight Ventures", amount: "115,000.00", currency: "USDC", status: "Overdue", dueDate: "Sep 28, 2026" },
  { id: "INV-2026-080", recipient: "Oasis Holdings", amount: "3,250.00", currency: "USDC", status: "Paid", dueDate: "Sep 25, 2026" },
  { id: "INV-2026-079", recipient: "Meridian Systems", amount: "18,900.00", currency: "EURC", status: "Pending", dueDate: "Oct 22, 2026" },
  { id: "INV-2026-078", recipient: "Crestwood Energy", amount: "42,000.00", currency: "USDC", status: "Paid", dueDate: "Sep 15, 2026" },
  { id: "INV-2026-077", recipient: "Nova Therapeutics", amount: "8,750.00", currency: "USDC", status: "Pending", dueDate: "Oct 28, 2026" },
];

export function Invoices() {
  const [activeTab, setActiveTab] = useState("All");

  return (
    <AppLayout activeNav="Invoices">
      <div style={{ position: "relative", minHeight: "100%", padding: "40px 0" }}>
        
        {/* Background decorative element */}
        <div style={{
          position: "absolute",
          top: 0,
          right: 0,
          width: "600px",
          height: "600px",
          background: "radial-gradient(circle at top right, var(--arc-teal-glow), transparent 70%)",
          pointerEvents: "none",
          zIndex: 0
        }} />

        <div style={{
          maxWidth: 1080,
          margin: "0 auto",
          padding: "0 24px",
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          gap: 32
        }}>
          
          {/* Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <div style={{
                fontFamily: "var(--arc-font-mono)",
                color: "var(--arc-gold)",
                fontSize: 12,
                letterSpacing: "0.15em",
                marginBottom: 12
              }}>
                {`{INVOICES}`}
              </div>
              <h1 style={{
                fontSize: 36,
                fontWeight: 600,
                color: "var(--arc-white)",
                letterSpacing: "-0.02em",
                margin: 0
              }}>
                Invoices
              </h1>
            </div>
            <button style={{
              background: "var(--arc-teal)",
              color: "var(--arc-navy)",
              border: "none",
              padding: "10px 20px",
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
              boxShadow: "0 0 16px var(--arc-teal-dim)",
              transition: "all 0.2s"
            }}>
              Create New
            </button>
          </div>

          {/* Summary Bar */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 20
          }}>
            {[
              { label: "Total Volume", value: "$4.2M", sub: "All time" },
              { label: "Pending", value: "$142,500", sub: "12 invoices" },
              { label: "Collection Rate", value: "94.2%", sub: "Last 30 days" }
            ].map((stat, i) => (
              <div key={i} style={{
                background: "var(--arc-card)",
                border: "1px solid var(--arc-border)",
                borderRadius: 12,
                padding: 24,
                display: "flex",
                flexDirection: "column",
                gap: 8
              }}>
                <div style={{ color: "var(--arc-muted)", fontSize: 13, fontWeight: 500 }}>{stat.label}</div>
                <div style={{ color: "var(--arc-white)", fontSize: 28, fontWeight: 600 }}>{stat.value}</div>
                <div style={{ color: "var(--arc-muted-2)", fontSize: 12 }}>{stat.sub}</div>
              </div>
            ))}
          </div>

          {/* Filter Bar */}
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 8
          }}>
            <div style={{ display: "flex", gap: 8 }}>
              {["All", "Pending", "Paid", "Overdue"].map(tab => (
                <button key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{
                  background: activeTab === tab ? "var(--arc-card-hover)" : "transparent",
                  color: activeTab === tab ? "var(--arc-white)" : "var(--arc-muted)",
                  border: activeTab === tab ? "1px solid var(--arc-border)" : "1px solid transparent",
                  padding: "8px 16px",
                  borderRadius: 8,
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: "pointer",
                  transition: "all 0.2s"
                }}>
                  {tab}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: 12 }}>
              <select style={{
                background: "var(--arc-card)",
                color: "var(--arc-white)",
                border: "1px solid var(--arc-border)",
                padding: "8px 16px",
                borderRadius: 8,
                fontSize: 14,
                outline: "none",
                cursor: "pointer"
              }}>
                <option>All Currencies</option>
                <option>USDC</option>
                <option>EURC</option>
              </select>
              
              <div style={{
                position: "relative",
                display: "flex",
                alignItems: "center"
              }}>
                <span style={{ position: "absolute", left: 12, color: "var(--arc-muted)" }}>⌕</span>
                <input 
                  type="text" 
                  placeholder="Search invoices..." 
                  style={{
                    background: "var(--arc-card)",
                    color: "var(--arc-white)",
                    border: "1px solid var(--arc-border)",
                    padding: "8px 16px 8px 36px",
                    borderRadius: 8,
                    fontSize: 14,
                    width: 240,
                    outline: "none"
                  }} 
                />
              </div>
            </div>
          </div>

          {/* Table */}
          <div style={{
            background: "var(--arc-card)",
            border: "1px solid var(--arc-border)",
            borderRadius: 12,
            overflow: "hidden"
          }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--arc-border)", background: "rgba(0,0,0,0.2)" }}>
                  <th style={{ padding: "16px 24px", color: "var(--arc-muted-2)", fontSize: 12, fontWeight: 500 }}>Invoice #</th>
                  <th style={{ padding: "16px 24px", color: "var(--arc-muted-2)", fontSize: 12, fontWeight: 500 }}>Recipient</th>
                  <th style={{ padding: "16px 24px", color: "var(--arc-muted-2)", fontSize: 12, fontWeight: 500 }}>Amount</th>
                  <th style={{ padding: "16px 24px", color: "var(--arc-muted-2)", fontSize: 12, fontWeight: 500 }}>Status</th>
                  <th style={{ padding: "16px 24px", color: "var(--arc-muted-2)", fontSize: 12, fontWeight: 500 }}>Due Date</th>
                  <th style={{ padding: "16px 24px", color: "var(--arc-muted-2)", fontSize: 12, fontWeight: 500, textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {INVOICES.map((inv, i) => {
                  const isPaid = inv.status === "Paid";
                  const isPending = inv.status === "Pending";
                  const isOverdue = inv.status === "Overdue";

                  return (
                    <tr key={inv.id} style={{ 
                      borderBottom: "1px solid var(--arc-border)",
                      background: i % 2 === 0 ? "transparent" : "var(--arc-navy-2)",
                      position: "relative"
                    }}>
                      <td style={{ padding: "16px 24px" }}>
                        {isPaid && (
                          <div style={{
                            position: "absolute",
                            left: 0, top: 0, bottom: 0, width: 2,
                            background: "var(--arc-teal)",
                            boxShadow: "0 0 8px var(--arc-teal)"
                          }} />
                        )}
                        <span style={{ color: "var(--arc-white)", fontFamily: "var(--arc-font-mono)", fontSize: 13 }}>{inv.id}</span>
                      </td>
                      <td style={{ padding: "16px 24px", color: "var(--arc-white)", fontSize: 14 }}>{inv.recipient}</td>
                      <td style={{ padding: "16px 24px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ color: "var(--arc-white)", fontWeight: 500 }}>{inv.amount}</span>
                          <span style={{ color: "var(--arc-muted)", fontSize: 12 }}>{inv.currency}</span>
                        </div>
                      </td>
                      <td style={{ padding: "16px 24px" }}>
                        <div style={{
                          display: "inline-flex",
                          alignItems: "center",
                          padding: "4px 10px",
                          borderRadius: 999,
                          fontSize: 11,
                          fontWeight: 600,
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                          background: isPaid ? "var(--arc-teal-dim)" : isPending ? "rgba(201,168,76,0.1)" : "rgba(239,68,68,0.1)",
                          color: isPaid ? "var(--arc-teal)" : isPending ? "var(--arc-gold)" : "var(--arc-danger)",
                          border: `1px solid ${isPaid ? 'rgba(0,212,200,0.2)' : isPending ? 'rgba(201,168,76,0.2)' : 'rgba(239,68,68,0.2)'}`,
                          boxShadow: isPaid ? "0 0 10px var(--arc-teal-glow)" : "none"
                        }}>
                          {inv.status}
                        </div>
                      </td>
                      <td style={{ padding: "16px 24px", color: "var(--arc-muted)", fontSize: 14 }}>{inv.dueDate}</td>
                      <td style={{ padding: "16px 24px", textAlign: "right" }}>
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                          <button style={{
                            background: "transparent",
                            border: "1px solid var(--arc-border)",
                            color: "var(--arc-muted)",
                            padding: "6px 12px",
                            borderRadius: 6,
                            fontSize: 12,
                            cursor: "pointer",
                            transition: "all 0.2s"
                          }}>
                            View
                          </button>
                          <button style={{
                            background: "transparent",
                            border: "1px solid var(--arc-border)",
                            color: "var(--arc-muted)",
                            padding: "6px 12px",
                            borderRadius: 6,
                            fontSize: 12,
                            cursor: "pointer",
                            transition: "all 0.2s"
                          }}>
                            Share
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            
            {/* Pagination */}
            <div style={{
              padding: "16px 24px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderTop: "1px solid var(--arc-border)",
              background: "rgba(0,0,0,0.1)"
            }}>
              <span style={{ color: "var(--arc-muted)", fontSize: 13 }}>
                Showing 1 to 8 of 47 invoices
              </span>
              <div style={{ display: "flex", gap: 8 }}>
                <button style={{
                  background: "var(--arc-card)",
                  border: "1px solid var(--arc-border)",
                  color: "var(--arc-muted)",
                  padding: "6px 12px",
                  borderRadius: 6,
                  fontSize: 13,
                  cursor: "not-allowed",
                  opacity: 0.5
                }}>
                  Previous
                </button>
                <button style={{
                  background: "var(--arc-card-hover)",
                  border: "1px solid var(--arc-border)",
                  color: "var(--arc-white)",
                  padding: "6px 12px",
                  borderRadius: 6,
                  fontSize: 13,
                  cursor: "pointer"
                }}>
                  Next
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>
    </AppLayout>
  );
}
