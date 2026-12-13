"use client";

import React, { useMemo, useState } from "react";
import { FiTrendingUp, FiClock, FiAward, FiArrowDownLeft } from "react-icons/fi";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { usePayment } from "@/hooks/payment/usePayment";
import { getFriendlyMessage } from "@/lib/error-messages";

const RANGES = [3, 6, 12];

/** Label for a series bucket. Accepts "YYYY-MM" keys or a ready-made label. */
const bucketLabel = (m: any) => {
  const key = String(m?.key ?? m?.month ?? "");
  const match = key.match(/^(\d{4})-(\d{1,2})/);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, 1).toLocaleString("en-US", { month: "short" });
  }
  return String(m?.label ?? m?.month ?? m?.key ?? "");
};

export default function PaymentsOverviewPage() {
  const { useWallet, useEarnings } = usePayment();
  const [months, setMonths] = useState(6);

  const { data: wallet, isLoading: walletLoading, isError: walletError, error: walletErr, refetch: refetchWallet } = useWallet();
  const { data: earnings, isLoading: earningsLoading, isError: earningsError, error: earningsErr, refetch: refetchEarnings } = useEarnings(months);
  const isLoading = walletLoading || (earningsLoading && !earnings);
  const isError = walletError || earningsError;

  const currency = earnings?.currency || wallet?.currency || "NGN";
  const money = (val: number | string, digits = 2) =>
    new Intl.NumberFormat("en-NG", { style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(Number(val) || 0);

  // All-time totals come from the server, so they no longer depend on how many transactions are loaded.
  const totals = earnings?.totals;
  const pending = (Number(totals?.inEscrow) || 0) + (Number(totals?.pendingWithdrawals) || 0);

  const KPI_DATA = [
    { id: "available", title: "Available Balance", amount: money(wallet?.balance || 0), subtitle: "Available for withdrawal", icon: <FiTrendingUp size={16} />, theme: "primary" },
    { id: "pending", title: "Pending Balance", amount: money(pending), subtitle: "In escrow & processing", icon: <FiClock size={16} />, theme: "glass" },
    { id: "earnings", title: "Total Earnings", amount: money(totals?.earned || 0), subtitle: "All-time income received", icon: <FiAward size={16} />, theme: "glass" },
    { id: "withdrawn", title: "Total Withdrawn", amount: money(totals?.withdrawn || 0), subtitle: "Successfully withdrawn funds", icon: <FiArrowDownLeft size={16} />, theme: "glass" },
  ];

  const chartData = useMemo(
    () =>
      (earnings?.series || []).map((m: any) => ({
        month: bucketLabel(m),
        revenue: Number(m.earned) || 0,
      })),
    [earnings?.series]
  );

  const totalRevenue = Number(earnings?.periodEarned ?? chartData.reduce((acc, c) => acc + c.revenue, 0));
  const hasRevenue = totalRevenue > 0;
  const compact = (v: number) =>
    new Intl.NumberFormat("en-NG", { notation: "compact", maximumFractionDigits: 1 }).format(v);

  return (
    <div className="flex flex-col w-full px-5 lg:px-0">
      {isError && (
        <div role="alert" className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-accent-red-alt/40 bg-accent-red-alt/10 px-4 py-3 text-sm text-accent-red-alt">
          <span>{getFriendlyMessage(walletErr ?? earningsErr, "payments.load")}</span>
          <button onClick={() => { refetchWallet(); refetchEarnings(); }} className="self-start sm:self-auto underline font-medium">Try again</button>
        </div>
      )}

      {/* KPI CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 w-full mb-10 lg:mb-15">
        {KPI_DATA.map((kpi) => (
          <div
            key={kpi.id}
            className={`relative overflow-hidden rounded-[30px] lg:rounded-[40.38px] p-6 flex flex-col justify-between min-h-44 transition-transform hover:scale-[1.02] border shadow-lg ${
              kpi.theme === "primary"
                ? "bg-primary-green border-primary-green shadow-primary-green/20"
                : "bg-black/10 border-white/20 backdrop-blur-xl shadow-primary-green/5"
            }`}
          >
            <div className="flex items-center justify-between z-10 w-full text-white">
              <span className="font-normal text-[14px] lg:text-[16px] leading-5.5">{kpi.title}</span>
              <div className={`w-7 h-7 rounded-[10px] flex items-center justify-center backdrop-blur-sm ${kpi.theme === "primary" ? "bg-black/10 text-white" : "bg-primary-blue/10 text-white"}`}>
                {kpi.icon}
              </div>
            </div>
            <div className="flex flex-col gap-2 z-10 mt-4 lg:mt-0 text-white">
              {isLoading ? (
                <span className="h-8 w-3/4 rounded-lg bg-white/20 animate-pulse" aria-label="Loading" />
              ) : (
                <span className="font-semibold text-[24px] lg:text-[26px] leading-8 tracking-tight truncate" title={kpi.amount}>{kpi.amount}</span>
              )}
              <span className="font-normal text-[13px] lg:text-[14px] leading-5 text-white/85">{kpi.subtitle}</span>
            </div>
          </div>
        ))}
      </div>

      {/* CHART AREA */}
      <div className="w-full flex flex-col gap-6 bg-black/10 border border-white/20 backdrop-blur-lg rounded-[30px] p-5 lg:p-10 shadow-xl shadow-primary-green/5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between w-full gap-4">
          <div className="flex flex-col gap-1">
            <h3 className="font-inter font-semibold text-[18px] leading-7 text-primary-green">Earnings Trend</h3>
            <p className="font-raleway font-normal text-[14px] leading-5 text-white/60">Last {months} months</p>
          </div>
          <div className="flex items-center gap-1 self-start lg:self-auto" role="group" aria-label="Chart range">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setMonths(r)}
                aria-pressed={months === r}
                className={`px-3 py-1.5 rounded-full text-[13px] font-medium border transition-colors ${
                  months === r ? "bg-primary-green/20 border-primary-green/60 text-primary-green" : "border-white/20 text-white/60 hover:text-white"
                }`}
              >
                {r}M
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full border border-white/50 shadow-sm self-start lg:self-auto">
            <span className="font-raleway font-normal text-[14px] leading-5 text-white">Earned in this period:</span>
            <span className="font-raleway font-semibold text-[14px] leading-5 text-primary-green">{money(totalRevenue, 0)}</span>
          </div>
        </div>

        <div className="relative w-full h-72 lg:h-100 text-white">
          {!isLoading && !hasRevenue && (
            <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
              <p className="text-sm text-white/60 text-center px-6">No earnings in the last {months} months yet. Released escrow payments will show up here.</p>
            </div>
          )}
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 8, left: 0, bottom: 10 }}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#73BF44" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#73BF44" stopOpacity={0} />
                </linearGradient>
              </defs>
              {/* currentColor follows the theme (the wrapper uses text-white, which flips in Light) */}
              <CartesianGrid strokeDasharray="5 5" stroke="currentColor" strokeOpacity={0.1} />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "currentColor", fillOpacity: 0.6, fontSize: 13 }} dy={10} />
              <YAxis width={56} axisLine={false} tickLine={false} tick={{ fill: "currentColor", fillOpacity: 0.6, fontSize: 13 }} tickFormatter={(v) => compact(Number(v))} allowDecimals={false} />
              <Tooltip
                formatter={(v: any) => [money(Number(v), 0), "Earned"]}
                contentStyle={{ backgroundColor: "#1a1a1a", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.15)", color: "#FFF" }}
                labelStyle={{ color: "#FFF" }}
                itemStyle={{ color: "#73BF44", fontWeight: "bold" }}
              />
              <Area type="monotone" dataKey="revenue" stroke="#73BF44" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
