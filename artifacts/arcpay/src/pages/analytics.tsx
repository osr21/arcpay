import { useGetDashboardSummary, useGetDashboardActivity, useListInvoices } from "@workspace/api-client-react";
import { formatCurrency } from "@/lib/utils";
import { TrendingUp, BarChart2, PieChart, DollarSign, RefreshCw, Loader2 } from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, PieChart as RechartsPie, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { useMemo } from "react";
import { useProtocolFees } from "@/hooks/use-protocol-fees";

const TEAL = "#00D4C8";
const GOLD = "#C9A84C";
const DANGER = "#EF4444";
const MUTED = "#4A6580";
const PIE_COLORS = [TEAL, GOLD, DANGER, "#7A9BBE", "#22C55E"];

function Card({ label, children, action }: { label: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 12, padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 10, letterSpacing: "0.12em", fontWeight: 700 }}>{label}</div>
        {action}
      </div>
      {children}
    </div>
  );
}

const tooltipStyle = {
  background: "var(--arc-card)", border: "1px solid var(--arc-border)",
  borderRadius: 8, color: "var(--arc-white)", fontSize: 12,
  fontFamily: "'Space Mono', monospace",
};

export default function AnalyticsPage() {
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: invoices, isLoading: invLoading } = useListInvoices({});
  const { data: activity } = useGetDashboardActivity();
  const { totalUsdc: feesUsdc, totalEurc: feesEurc, isLoading: feesLoading, refetch: refetchFees } = useProtocolFees();

  // ── Volume by month ───────────────────────────────────────────────────────
  const volumeByMonth = useMemo(() => {
    if (!invoices) return [];
    const map: Record<string, { month: string; USDC: number; EURC: number }> = {};
    for (const inv of invoices) {
      const d = new Date(inv.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
      if (!map[key]) map[key] = { month: label, USDC: 0, EURC: 0 };
      const amt = parseFloat(inv.amount ?? "0");
      if (inv.currency === "EURC") map[key].EURC += amt;
      else map[key].USDC += amt;
    }
    return Object.values(map).slice(-6);
  }, [invoices]);

  // ── Status distribution ───────────────────────────────────────────────────
  const statusDist = useMemo(() => {
    if (!invoices) return [];
    const map: Record<string, number> = {};
    for (const inv of invoices) map[inv.status] = (map[inv.status] ?? 0) + 1;
    return Object.entries(map).map(([name, value]) => ({ name: name.toUpperCase(), value }));
  }, [invoices]);

  // ── Currency split ────────────────────────────────────────────────────────
  const currencySplit = useMemo(() => {
    if (!invoices) return [];
    let usdc = 0, eurc = 0;
    for (const inv of invoices) {
      const amt = parseFloat(inv.amount ?? "0");
      if (inv.currency === "EURC") eurc += amt; else usdc += amt;
    }
    return [
      { name: "USDC", value: Math.round(usdc * 100) / 100 },
      { name: "EURC", value: Math.round(eurc * 100) / 100 },
    ].filter(c => c.value > 0);
  }, [invoices]);

  // ── Activity trend (last 7 days) ─────────────────────────────────────────
  const activityTrend = useMemo(() => {
    const days: { day: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push({ day: d.toLocaleDateString("en-US", { weekday: "short" }), count: 0 });
    }
    if (activity) {
      for (const ev of activity) {
        const d = new Date(ev.timestamp);
        const label = d.toLocaleDateString("en-US", { weekday: "short" });
        const slot = days.find(x => x.day === label);
        if (slot) slot.count++;
      }
    }
    return days;
  }, [activity]);

  // ── KPI helpers ───────────────────────────────────────────────────────────
  const collectionRate = summary && summary.countReceived + summary.countPending > 0
    ? Math.round((summary.countReceived / (summary.countReceived + summary.countPending + summary.countOverdue)) * 100)
    : 0;
  const avgInvoiceSize = invoices && invoices.length > 0
    ? invoices.reduce((s, i) => s + parseFloat(i.amount ?? "0"), 0) / invoices.length
    : 0;

  const isLoading = summaryLoading || invLoading;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>

      {/* Header */}
      <div>
        <div style={{ fontFamily: "'Space Mono', monospace", color: "var(--arc-gold)", fontSize: 11, letterSpacing: "0.15em", fontWeight: 700, marginBottom: 8 }}>
          {"{ANALYTICS}"}
        </div>
        <h1 style={{ fontSize: 32, fontWeight: 600, color: "var(--arc-white)", margin: "0 0 6px", letterSpacing: "-0.02em" }}>Analytics</h1>
        <p style={{ color: "var(--arc-muted)", fontSize: 14, margin: 0 }}>Payment volume, collection performance, and protocol revenue.</p>
      </div>

      {/* KPI row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14 }}>
        {[
          { label: "Collection Rate", value: isLoading ? "—" : `${collectionRate}%`, sub: "paid / (paid + pending + overdue)", icon: <TrendingUp size={18} />, color: TEAL },
          { label: "Avg Invoice Size", value: isLoading ? "—" : formatCurrency(avgInvoiceSize.toFixed(2), "USDC"), sub: `across ${invoices?.length ?? 0} invoices`, icon: <BarChart2 size={18} />, color: GOLD },
          { label: "Protocol Fees (USDC)", value: feesLoading ? "—" : `$${feesUsdc.toFixed(4)}`, sub: "earned from escrow releases", icon: <DollarSign size={18} />, color: TEAL },
          { label: "Protocol Fees (EURC)", value: feesLoading ? "—" : `€${feesEurc.toFixed(4)}`, sub: `${feesLoading ? "…" : ""} total fee events`, icon: <PieChart size={18} />, color: GOLD },
        ].map((kpi, i) => (
          <div key={i} style={{ background: "var(--arc-card)", border: "1px solid var(--arc-border)", borderRadius: 12, padding: 20 }}>
            <div style={{ color: kpi.color, background: `color-mix(in srgb, ${kpi.color} 12%, transparent)`, width: 34, height: 34, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12 }}>
              {kpi.icon}
            </div>
            <div style={{ color: "var(--arc-muted)", fontSize: 11, marginBottom: 4 }}>{kpi.label}</div>
            <div style={{ fontSize: 22, fontWeight: 700, fontFamily: "'Space Mono', monospace", color: "var(--arc-white)", letterSpacing: "-0.02em", marginBottom: 2 }}>{kpi.value}</div>
            <div style={{ fontSize: 10, color: "var(--arc-muted-2)" }}>{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Volume by month + Activity trend */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 20 }}>

        <Card label="{VOLUME BY MONTH}">
          {isLoading ? (
            <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Loader2 size={24} style={{ color: "var(--arc-teal)", animation: "spin 1s linear infinite" }} />
            </div>
          ) : volumeByMonth.length === 0 ? (
            <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--arc-muted)", fontSize: 13 }}>No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={volumeByMonth} barSize={18} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="month" tick={{ fill: "var(--arc-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--arc-muted)", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `$${v >= 1000 ? `${(v/1000).toFixed(1)}k` : v}`} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number, name: string) => [`$${v.toLocaleString()}`, name]} />
                <Legend wrapperStyle={{ fontSize: 11, color: "var(--arc-muted)" }} />
                <Bar dataKey="USDC" fill={TEAL} radius={[3, 3, 0, 0]} />
                <Bar dataKey="EURC" fill={GOLD} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card label="{ACTIVITY (7D)}">
          {activityTrend.length === 0 ? (
            <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--arc-muted)", fontSize: 13 }}>No data</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={activityTrend}>
                <defs>
                  <linearGradient id="tealGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={TEAL} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={TEAL} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="day" tick={{ fill: "var(--arc-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--arc-muted)", fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [v, "Events"]} />
                <Area type="monotone" dataKey="count" stroke={TEAL} strokeWidth={2} fill="url(#tealGrad)" dot={{ fill: TEAL, r: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* Status + Currency split */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>

        <Card label="{STATUS DISTRIBUTION}">
          {isLoading || statusDist.length === 0 ? (
            <div style={{ height: 180, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--arc-muted)", fontSize: 13 }}>
              {isLoading ? <Loader2 size={20} style={{ color: "var(--arc-teal)", animation: "spin 1s linear infinite" }} /> : "No invoices yet"}
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <ResponsiveContainer width={160} height={160}>
                <RechartsPie>
                  <Pie data={statusDist} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={72} paddingAngle={3}>
                    {statusDist.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: number, name: string) => [v, name]} />
                </RechartsPie>
              </ResponsiveContainer>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                {statusDist.map((s, i) => (
                  <div key={s.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                      <span style={{ width: 8, height: 8, borderRadius: "50%", background: PIE_COLORS[i % PIE_COLORS.length], display: "inline-block" }} />
                      <span style={{ fontSize: 12, color: "var(--arc-muted)", fontFamily: "'Space Mono', monospace" }}>{s.name}</span>
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 700, color: "var(--arc-white)", fontFamily: "'Space Mono', monospace" }}>{s.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card label="{CURRENCY SPLIT}" action={
          <button onClick={refetchFees} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--arc-muted-2)", padding: 2 }}>
            <RefreshCw size={12} />
          </button>
        }>
          {isLoading || currencySplit.length === 0 ? (
            <div style={{ height: 180, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--arc-muted)", fontSize: 13 }}>
              {isLoading ? <Loader2 size={20} style={{ color: "var(--arc-teal)", animation: "spin 1s linear infinite" }} /> : "No invoices yet"}
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <ResponsiveContainer width={160} height={160}>
                <RechartsPie>
                  <Pie data={currencySplit} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={72} paddingAngle={3}>
                    {currencySplit.map((_, i) => <Cell key={i} fill={[TEAL, GOLD][i % 2]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: number, name: string) => [`$${v.toLocaleString()}`, name]} />
                </RechartsPie>
              </ResponsiveContainer>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
                {currencySplit.map((c, i) => (
                  <div key={c.name}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                      <span style={{ fontSize: 12, color: "var(--arc-muted)", fontFamily: "'Space Mono', monospace", display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ width: 8, height: 8, borderRadius: "50%", background: [TEAL, GOLD][i % 2], display: "inline-block" }} />
                        {c.name}
                      </span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: "var(--arc-white)", fontFamily: "'Space Mono', monospace" }}>
                        ${c.value.toLocaleString()}
                      </span>
                    </div>
                    <div style={{ height: 4, borderRadius: 2, background: "var(--arc-navy-2)" }}>
                      <div style={{
                        height: "100%", borderRadius: 2,
                        background: [TEAL, GOLD][i % 2],
                        width: `${Math.round(c.value / currencySplit.reduce((s, x) => s + x.value, 0) * 100)}%`
                      }} />
                    </div>
                  </div>
                ))}
                <div style={{ borderTop: "1px solid var(--arc-border)", paddingTop: 10, marginTop: 4 }}>
                  <div style={{ fontSize: 11, color: "var(--arc-muted)" }}>Protocol revenue earned</div>
                  <div style={{ fontSize: 14, fontWeight: 700, fontFamily: "'Space Mono', monospace", color: "var(--arc-teal)", marginTop: 2 }}>
                    {feesLoading ? "…" : `$${feesUsdc.toFixed(4)} USDC  ·  €${feesEurc.toFixed(4)} EURC`}
                  </div>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }`}</style>
    </div>
  );
}
