"use client";
import React, { useMemo } from "react";
import { FiLock, FiCheckCircle, FiZap } from "react-icons/fi";
import EmptyState from "@/components/ui/EmptyState";
import { useEscrow } from "@/hooks/escrow/useEscrow";
import { getFriendlyMessage } from "@/lib/error-messages";

/**
 * The backend (GET personal escrow payments) returns the escrow payments the user has RECEIVED:
 *   { payments: Transaction[], pagination: { page, limit, total, totalPages } }
 * where each transaction is a completed ESCROW_CREDIT with
 *   description: 'Escrow payment for milestone "<title>" — <project>'
 *   metadata: { escrowId, milestoneId, projectName, isAutoReleased }
 * The page used to expect a list of projects with milestones, which this endpoint never returns,
 * so it always showed "No Escrow Payments".
 */

type Payment = {
  id: string;
  amount: number;
  createdAt: string;
  reference: string | null;
  milestoneTitle: string;
  projectName: string;
  isAutoReleased: boolean;
};

const extractPayments = (raw: any): any[] => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  for (const key of ["payments", "data", "transactions"]) if (Array.isArray(raw[key])) return raw[key];
  return [];
};

const toPayment = (tx: any): Payment => {
  const meta = (tx?.metadata && typeof tx.metadata === "object" ? tx.metadata : {}) as any;
  const desc: string = tx?.description || "";
  const milestoneTitle = desc.match(/milestone\s+"([^"]+)"/i)?.[1] || meta.milestoneTitle || "Milestone payment";
  const projectName = meta.projectName || desc.split("—").pop()?.trim() || "Other payments";
  return {
    id: String(tx?.id ?? tx?.reference ?? Math.random()),
    amount: Number(tx?.amount) || 0,
    createdAt: tx?.createdAt,
    reference: tx?.reference ?? null,
    milestoneTitle,
    projectName,
    isAutoReleased: Boolean(meta.isAutoReleased),
  };
};

const money = (n: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(n) || 0);

const formatDate = (v?: string) =>
  v ? new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric" }).format(new Date(v)) : "";

export default function EscrowPaymentsPage() {
  const { usePersonalEscrowPayments } = useEscrow();
  const { data, isLoading, isError, error, refetch } = usePersonalEscrowPayments();

  const payments = useMemo(() => extractPayments(data).map(toPayment), [data]);
  const totalCount = Number((data as any)?.pagination?.total ?? payments.length);

  // Group by project, newest payment first
  const groups = useMemo(() => {
    const map = new Map<string, { name: string; total: number; items: Payment[] }>();
    payments.forEach((p) => {
      const g = map.get(p.projectName) || { name: p.projectName, total: 0, items: [] };
      g.total += p.amount;
      g.items.push(p);
      map.set(p.projectName, g);
    });
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.items[0]?.createdAt || 0).getTime() - new Date(a.items[0]?.createdAt || 0).getTime()
    );
  }, [payments]);

  const totalReceived = payments.reduce((a, p) => a + p.amount, 0);

  if (isLoading) {
    return (
      <div className="flex w-full justify-center py-10" role="status" aria-label="Loading escrow payments">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-green"></div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col w-full px-5 lg:px-0 pb-10">
        <div role="alert" className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-accent-red-alt/40 bg-accent-red-alt/10 px-4 py-3 text-sm text-accent-red-alt">
          <span>{getFriendlyMessage(error, "payments.load")}</span>
          <button onClick={() => refetch()} className="self-start sm:self-auto underline font-medium">Try again</button>
        </div>
      </div>
    );
  }

  if (payments.length === 0) {
    return (
      <div className="flex flex-col w-full px-5 lg:px-0 pb-10">
        <EmptyState
          icon={<FiLock size={32} strokeWidth={1.5} />}
          title="No Escrow Payments Yet"
          description="When a project owner approves one of your milestones, the payment released to you will show up here."
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full px-5 lg:px-0 gap-7.5 pb-10">
      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Received from escrow", value: money(totalReceived) },
          { label: "Payments", value: String(totalCount) },
          { label: "Projects", value: String(groups.length) },
        ].map((s) => (
          <div key={s.label} className="bg-black/10 backdrop-blur-xl border border-white/30 rounded-[24px] px-6 py-5 flex flex-col gap-1">
            <span className="font-raleway text-[14px] text-white/60">{s.label}</span>
            <span className="font-raleway font-semibold text-[22px] lg:text-[26px] text-white truncate" title={s.value}>{s.value}</span>
          </div>
        ))}
      </div>

      {/* One card per project */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-7.5 w-full">
        {groups.map((group) => (
          <section
            key={group.name}
            className="flex flex-col w-full min-w-0 bg-black/10 backdrop-blur-xl border border-white/30 rounded-[30px] lg:rounded-[40px] p-5 sm:p-6 lg:p-8 shadow-xl shadow-primary-blue/5"
          >
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 mb-5">
              <h2 className="font-raleway font-semibold text-[20px] lg:text-[22px] leading-7 text-white wrap-break-word min-w-0">{group.name}</h2>
              <span className="font-raleway font-semibold text-[18px] text-primary-green shrink-0">{money(group.total)}</span>
            </div>

            <ul className="flex flex-col gap-3">
              {group.items.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-3 bg-black/10 border border-white/30 rounded-[20px] p-4 hover:bg-white/10 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FiCheckCircle className="text-primary-green shrink-0" size={18} aria-hidden />
                    <div className="flex flex-col min-w-0">
                      <span className="font-raleway font-medium text-[15px] lg:text-[16px] text-white/90 truncate">{p.milestoneTitle}</span>
                      <span className="font-raleway text-[13px] text-white/50 flex flex-wrap items-center gap-x-2">
                        {formatDate(p.createdAt)}
                        {p.isAutoReleased && (
                          <span className="inline-flex items-center gap-1 text-accent-yellow" title="Released automatically after the review period ended">
                            <FiZap size={12} /> Auto-released
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                  <span className="font-raleway font-semibold text-[15px] lg:text-[16px] text-white shrink-0">+{money(p.amount)}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {totalCount > payments.length && (
        <p className="text-center text-sm text-white/50">Showing your latest {payments.length} of {totalCount} payments.</p>
      )}
    </div>
  );
}
