import React from "react";
import { CheckCircle2, Lock, ArrowRight, ShieldCheck, Wallet, Activity } from "lucide-react";
import "./_shared/_group.css";

export function PayPage() {
  return (
    <div 
      className="min-h-screen w-full relative overflow-hidden"
      style={{ 
        backgroundColor: "var(--arc-navy)", 
        color: "var(--arc-white)",
        fontFamily: "var(--arc-font-sans)"
      }}
    >
      {/* Background Decorative Arcs */}
      <div className="absolute top-0 right-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <svg 
          className="absolute top-[-20%] right-[-10%] w-[80%] h-[80%] opacity-[0.03]" 
          viewBox="0 0 1000 1000" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M1000 500C1000 223.858 776.142 0 500 0C223.858 0 0 223.858 0 500" stroke="white" strokeWidth="2" strokeDasharray="10 10"/>
          <path d="M900 500C900 279.086 720.914 100 500 100C279.086 100 100 279.086 100 500" stroke="white" strokeWidth="1"/>
          <path d="M800 500C800 334.315 665.685 200 500 200C334.315 200 200 334.315 200 500" stroke="white" strokeWidth="1.5" strokeDasharray="5 5"/>
          <path d="M700 500C700 389.543 610.457 300 500 300C389.543 300 300 389.543 300 500" stroke="white" strokeWidth="0.5"/>
        </svg>
        <div 
          className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full blur-[120px] pointer-events-none"
          style={{ background: "radial-gradient(circle, var(--arc-teal-dim) 0%, transparent 70%)" }}
        />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-6 py-8 flex flex-col min-h-screen">
        
        {/* Top bar */}
        <header className="flex items-center justify-between mb-16">
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg"
              style={{ backgroundColor: "var(--arc-navy-3)", border: "1px solid var(--arc-border)" }}
            >
              <Activity 
                size={22} 
                style={{ color: "var(--arc-teal)" }} 
              />
            </div>
            <div>
              <div className="text-xl font-bold tracking-tight">ArcPay</div>
            </div>
          </div>
          <div 
            className="text-sm font-medium px-4 py-1.5 rounded-full"
            style={{ 
              backgroundColor: "var(--arc-navy-2)", 
              border: "1px solid var(--arc-border)",
              color: "var(--arc-muted)",
              fontFamily: "var(--arc-font-mono)"
            }}
          >
            Powered by Arc Network
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Invoice Details */}
          <div className="lg:col-span-7 flex flex-col space-y-6">
            <div 
              className="rounded-2xl p-8 backdrop-blur-sm"
              style={{ 
                backgroundColor: "var(--arc-card)", 
                border: "1px solid var(--arc-border)",
                boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)"
              }}
            >
              <div className="flex items-center justify-between mb-8">
                <div 
                  className="text-sm font-bold tracking-widest"
                  style={{ color: "var(--arc-gold)", fontFamily: "var(--arc-font-mono)" }}
                >
                  {"{INVOICE #0042}"}
                </div>
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20">
                  <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  <span className="text-xs font-bold text-amber-400 uppercase tracking-wider" style={{ fontFamily: "var(--arc-font-sans)" }}>Awaiting Payment</span>
                </div>
              </div>

              <div className="mb-10">
                <div className="text-sm uppercase tracking-wider mb-2" style={{ color: "var(--arc-muted)" }}>Amount Due</div>
                <div className="text-5xl font-bold tracking-tight">
                  48,000.00 <span style={{ color: "var(--arc-teal)" }}>USDC</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 mb-8">
                <div>
                  <div className="text-sm uppercase tracking-wider mb-2" style={{ color: "var(--arc-muted)" }}>From</div>
                  <div className="font-semibold text-lg mb-1">Nexus Corp Ltd</div>
                  <div className="text-sm font-mono" style={{ color: "var(--arc-muted-2)" }}>0x7A2…9D14</div>
                </div>
                <div>
                  <div className="text-sm uppercase tracking-wider mb-2" style={{ color: "var(--arc-muted)" }}>To (Recipient)</div>
                  <div className="font-semibold text-lg mb-1">Acme Design Studio</div>
                  <div className="text-sm font-mono" style={{ color: "var(--arc-muted-2)" }}>0x3f4a…8b2c</div>
                </div>
              </div>

              <div 
                className="h-px w-full my-8" 
                style={{ backgroundColor: "var(--arc-border)" }}
              />

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span style={{ color: "var(--arc-muted)" }}>Description</span>
                  <span className="font-medium text-right">Q1 software development milestone</span>
                </div>
                <div className="flex justify-between items-center">
                  <span style={{ color: "var(--arc-muted)" }}>Due Date</span>
                  <span className="font-medium">May 30, 2025</span>
                </div>
                <div className="flex justify-between items-center">
                  <span style={{ color: "var(--arc-muted)" }}>Escrow Rules</span>
                  <span className="font-medium">24h release delay</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Payment Flow */}
          <div className="lg:col-span-5">
            <div 
              className="rounded-2xl p-8 sticky top-8"
              style={{ 
                backgroundColor: "var(--arc-card)", 
                border: "1px solid var(--arc-border)"
              }}
            >
              <h2 className="text-2xl font-bold mb-2">Complete Payment</h2>
              <p className="mb-8" style={{ color: "var(--arc-muted)" }}>Follow the steps below to fund the escrow.</p>

              <div className="flex items-center gap-4 mb-8">
                <div className="h-1 flex-1 bg-teal-500 rounded-full" style={{ boxShadow: "0 0 10px var(--arc-teal-glow)" }}></div>
                <div className="h-1 flex-1 rounded-full" style={{ backgroundColor: "var(--arc-navy-3)" }}></div>
                <div className="h-1 flex-1 rounded-full" style={{ backgroundColor: "var(--arc-navy-3)" }}></div>
                <div className="text-xs font-mono ml-2" style={{ color: "var(--arc-muted)" }}>1/3</div>
              </div>

              <div className="space-y-6">
                
                {/* Step 1: Completed */}
                <div className="relative">
                  <div className="absolute left-4 top-10 bottom-[-24px] w-0.5 bg-teal-500/30 z-0"></div>
                  <div className="flex gap-4 relative z-10">
                    <div className="w-8 h-8 rounded-full bg-teal-500/20 text-teal-400 flex items-center justify-center flex-shrink-0 mt-1 border border-teal-500/30">
                      <CheckCircle2 size={16} />
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-lg mb-1" style={{ color: "var(--arc-white)" }}>Connect Wallet</div>
                      <div 
                        className="px-4 py-3 rounded-xl flex items-center justify-between border mt-3"
                        style={{ backgroundColor: "var(--arc-navy-2)", borderColor: "var(--arc-border)" }}
                      >
                        <div className="flex items-center gap-3">
                          <Wallet size={18} style={{ color: "var(--arc-muted)" }} />
                          <span className="font-mono text-sm">0x88c...42f9</span>
                        </div>
                        <span className="text-xs px-2 py-1 rounded bg-teal-500/10 text-teal-400 font-medium">Connected</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Step 2: Active */}
                <div className="relative">
                  <div className="absolute left-4 top-10 bottom-[-24px] w-0.5 z-0" style={{ backgroundColor: "var(--arc-border)" }}></div>
                  <div className="flex gap-4 relative z-10">
                    <div 
                      className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 shadow-[0_0_15px_rgba(0,212,200,0.3)]"
                      style={{ backgroundColor: "var(--arc-teal)", color: "var(--arc-navy)" }}
                    >
                      <span className="font-bold text-sm">2</span>
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-lg mb-1" style={{ color: "var(--arc-white)" }}>Approve USDC</div>
                      <p className="text-sm mb-4" style={{ color: "var(--arc-muted)" }}>Allow ArcPay to spend 48,000.00 USDC from your wallet.</p>
                      
                      <button 
                        className="w-full py-3.5 px-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all duration-300 hover:bg-teal-400 hover:-translate-y-0.5"
                        style={{ 
                          backgroundColor: "var(--arc-teal)", 
                          color: "var(--arc-navy)",
                          boxShadow: "0 4px 14px var(--arc-teal-glow)"
                        }}
                      >
                        Approve 48,000 USDC <ArrowRight size={18} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Step 3: Locked */}
                <div className="relative">
                  <div className="flex gap-4 relative z-10 opacity-40">
                    <div 
                      className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1"
                      style={{ backgroundColor: "var(--arc-navy-3)", border: "1px solid var(--arc-border)" }}
                    >
                      <Lock size={14} />
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-lg mb-1">Fund Escrow</div>
                      <p className="text-sm" style={{ color: "var(--arc-muted)" }}>Transfer funds to the smart contract.</p>
                    </div>
                  </div>
                </div>

              </div>

              <div 
                className="mt-8 p-4 rounded-xl flex items-start gap-3"
                style={{ backgroundColor: "var(--arc-navy-2)", border: "1px solid var(--arc-border)" }}
              >
                <ShieldCheck size={18} className="mt-0.5 flex-shrink-0" style={{ color: "var(--arc-teal)" }} />
                <p className="text-xs leading-relaxed" style={{ color: "var(--arc-muted)" }}>
                  Funds held in escrow until released • Arc Testnet • 0 confirmations needed for demo
                </p>
              </div>

            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="mt-16 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-sm bg-white/5 border border-white/5">
            <Lock size={12} style={{ color: "var(--arc-muted)" }} />
            <p className="text-xs font-mono" style={{ color: "var(--arc-muted)" }}>
              Secured by ArcPay escrow smart contract · <span style={{ color: "var(--arc-muted-2)" }}>0xfbbB…3Bdd</span>
            </p>
          </div>
        </footer>

      </div>
    </div>
  );
}
