"use client";
import { useMemo, useState } from "react";
import { FiArrowLeft, FiArrowDownRight, FiArrowUpRight, FiSearch, FiChevronLeft, FiChevronRight, FiAlertCircle } from "react-icons/fi";
import Button from "@/components/ui/Button";
import { usePayment } from "@/hooks/payment/usePayment";
import { getFriendlyMessage } from "@/lib/error-messages";
import { formatMoney } from "@/lib/format-money";

interface TransactionsViewProps {
  onBack?: () => void;
}

const LIMIT = 20;

const TYPE_FILTERS = [
  { label: "All", value: "" },
  { label: "Top-ups", value: "FUNDING" },
  { label: "Received", value: "ESCROW_CREDIT" },
  { label: "Escrow funding", value: "ESCROW_DEBIT" },
  { label: "Withdrawals", value: "WITHDRAWAL" },
];
const STATUS_FILTERS = [
  { label: "Any status", value: "" },
  { label: "Completed", value: "COMPLETED" },
  { label: "Pending", value: "PENDING" },
  { label: "Failed", value: "FAILED" },
];

const TYPE_LABEL: Record<string, string> = {
  FUNDING: "Wallet top-up",
  ESCROW_CREDIT: "Payment received",
  ESCROW_DEBIT: "Escrow funding",
  WITHDRAWAL: "Withdrawal",
};
const IS_CREDIT = (t: string) => t === "FUNDING" || t === "ESCROW_CREDIT";

const statusClass = (s: string) =>
  s === "COMPLETED"
    ? "bg-primary-green/10 text-primary-green border-primary-green/20"
    : s === "PENDING"
      ? "bg-accent-yellow/10 text-accent-yellow border-accent-yellow/20"
      : "bg-red-500/10 text-red-400 border-red-500/20";

export default function TransactionsView({ onBack }: TransactionsViewProps) {
  const { useTransactions, useWallet } = usePayment();
  const { data: walletData } = useWallet();
  const currencySymbol = walletData?.currency === "USD" ? "$" : "₦";

  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");

  // type / status are filtered by the backend, so paging stays correct
  const { data: txData, isLoading, isError, error, isFetching } = useTransactions(type || undefined, status || undefined, page, LIMIT);

  const all: any[] = Array.isArray(txData?.transactions) ? txData.transactions : [];
  const totalPages = Math.max(1, Number((txData as any)?.pagination?.totalPages ?? 1));

  // Search runs over the rows on screen (description, reference, type)
  const transactions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter((t) =>
      [t.description, t.reference, t.id, TYPE_LABEL[t.type], t.type].some((v) => String(v ?? "").toLowerCase().includes(q))
    );
  }, [all, query]);

  const pickType = (v: string) => { setType(v); setPage(1); };
  const pickStatus = (v: string) => { setStatus(v); setPage(1); };

  return (
    <div className="w-full min-h-screen relative overflow-x-hidden p-4 md:p-5 flex flex-col">
      <div className="relative z-10 w-full max-w-287.5 mx-auto flex flex-col h-full">

        {/* Header */}
        <div className="flex flex-col gap-5 mb-6 md:mb-8">
          <div className="flex items-start gap-4 md:gap-6">
            <Button
              variant="ghost"
              onClick={onBack}
              aria-label="Back"
              className="w-auto h-10 p-0 flex items-center justify-center border border-white/2 hover:border-white/10 shrink-0"
            >
              <FiArrowLeft size={20} className="text-white" />
            </Button>
            <div className="flex flex-col gap-1">
              <h1 className="font-raleway font-black text-[20px] md:text-[24px] text-white tracking-[-0.6px]">Transaction History</h1>
              <p className="font-raleway font-normal text-[13px] md:text-[14px] text-text-muted">
                Your wallet activity: top-ups, escrow funding, payments received and withdrawals.
              </p>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="flex items-center bg-white/5 border border-white/10 rounded-full px-4 py-2.5 lg:w-72">
              <FiSearch className="text-text-muted/80 mr-2.5 shrink-0" size={16} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search this page..."
                aria-label="Search transactions"
                className="bg-transparent border-none outline-none text-white text-[14px] font-raleway w-full min-w-0"
              />
            </div>

            <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-1 lg:pb-0">
              {TYPE_FILTERS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => pickType(f.value)}
                  aria-pressed={type === f.value}
                  className={`shrink-0 px-4 py-2 rounded-full border font-raleway font-semibold text-[12px] transition-colors ${
                    type === f.value ? "bg-primary-green/15 border-primary-green/30 text-primary-green" : "bg-white/5 border-white/10 text-white/70 hover:bg-white/10"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <select
              value={status}
              onChange={(e) => pickStatus(e.target.value)}
              aria-label="Filter by status"
              className="bg-white/5 border border-white/10 rounded-full px-4 py-2.5 text-[13px] text-white font-raleway outline-none lg:ml-auto"
            >
              {STATUS_FILTERS.map((f) => (
                <option key={f.value} value={f.value} className="text-black">{f.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="w-full bg-black/15 border border-white/5 rounded-3xl md:rounded-[30px] flex flex-col backdrop-blur-md overflow-hidden">
          <div className="w-full overflow-x-auto custom-scrollbar p-3 md:p-6">
            <div className="min-w-160 flex flex-col">
              <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-3 pb-4 mb-4 border-b border-white/10 px-4">
                <span className="font-raleway font-semibold text-[11px] md:text-[12px] text-text-muted/90 uppercase tracking-[1px]">Description</span>
                <span className="font-raleway font-semibold text-[11px] md:text-[12px] text-text-muted/90 uppercase tracking-[1px]">Date</span>
                <span className="font-raleway font-semibold text-[11px] md:text-[12px] text-text-muted/90 uppercase tracking-[1px]">Amount</span>
                <span className="font-raleway font-semibold text-[11px] md:text-[12px] text-text-muted/90 uppercase tracking-[1px] text-right">Status</span>
              </div>

              <div className="flex flex-col gap-2">
                {isLoading ? (
                  <div className="py-10 text-center text-white/50">Loading transactions...</div>
                ) : isError ? (
                  <div className="py-10 flex items-center justify-center gap-2 text-red-300 text-[14px]">
                    <FiAlertCircle size={16} /> {getFriendlyMessage(error, "payments.load")}
                  </div>
                ) : transactions.length === 0 ? (
                  <div className="py-10 text-center text-white/50">
                    {query || type || status ? "Nothing matches those filters." : "No transactions yet."}
                  </div>
                ) : (
                  transactions.map((trx: any) => {
                    const credit = IS_CREDIT(trx.type);
                    return (
                      <div key={trx.id} className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-3 items-center bg-white/5 hover:bg-white/10 transition-colors rounded-[20px] p-4">
                        <div className="flex items-center gap-4 min-w-0">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center border shrink-0 ${credit ? "bg-primary-green/10 border-primary-green/20 text-primary-green" : "bg-primary-blue/10 border-primary-blue/20 text-secondary-blue"}`}>
                            {credit ? <FiArrowDownRight size={18} /> : <FiArrowUpRight size={18} />}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-raleway font-bold text-[15px] text-white truncate">{trx.description || TYPE_LABEL[trx.type] || trx.type}</span>
                            <span className="font-raleway font-normal text-[12px] text-text-muted/90 truncate">{trx.reference || String(trx.id).substring(0, 8)}</span>
                          </div>
                        </div>

                        <span className="font-raleway font-normal text-[14px] text-white/70">
                          {new Date(trx.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </span>

                        <span className={`font-raleway font-bold text-[15px] ${credit ? "text-primary-green" : "text-white"}`}>
                          {credit ? "+" : "-"}{formatMoney(trx.amount, currencySymbol)}
                        </span>

                        <div className="text-right">
                          <span className={`inline-flex items-center justify-center border px-3 py-1 rounded-full font-raleway font-semibold text-[11px] uppercase tracking-[0.5px] ${statusClass(trx.status)}`}>
                            {trx.status}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-4 border-t border-white/5">
              <span className="font-raleway text-[12px] text-text-muted">Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1 || isFetching}
                  aria-label="Previous page"
                  className="w-9 h-9 rounded-full border border-white/10 flex items-center justify-center text-white disabled:opacity-30 hover:bg-white/10"
                >
                  <FiChevronLeft size={16} />
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages || isFetching}
                  aria-label="Next page"
                  className="w-9 h-9 rounded-full border border-white/10 flex items-center justify-center text-white disabled:opacity-30 hover:bg-white/10"
                >
                  <FiChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
