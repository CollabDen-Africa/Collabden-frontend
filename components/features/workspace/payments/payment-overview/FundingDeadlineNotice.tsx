"use client";
import { FiAlertTriangle, FiClock } from "react-icons/fi";

export interface FundingDeadlineInfo {
  state: "NONE" | "ON_TRACK" | "DUE_SOON" | "OVERDUE" | "FUNDED";
  daysLeft?: number | null;
  dueDate?: string | null;
}

/**
 * Tells the owner and collaborators where the escrow's funding deadline stands.
 * The backend works the state out (in Nigerian time), so this only displays it.
 * Nothing shows when there is no deadline or the escrow is already funded.
 */
export default function FundingDeadlineNotice({ info }: { info?: FundingDeadlineInfo | null; currencySymbol?: string }) {
  if (!info || info.state === "NONE" || info.state === "FUNDED") return null;

  const date = info.dueDate
    ? new Date(info.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "";
  const days = typeof info.daysLeft === "number" ? info.daysLeft : null;

  const overdue = info.state === "OVERDUE";
  const soon = info.state === "DUE_SOON";

  const text = overdue
    ? `The funding deadline${date ? ` (${date})` : ""} has passed and the escrow isn't funded yet.`
    : days === 0
      ? `The escrow needs to be funded today${date ? ` (${date})` : ""}.`
      : `The escrow needs to be funded by ${date || "the deadline"}${days !== null ? ` · ${days} day${days === 1 ? "" : "s"} left` : ""}.`;

  const tone = overdue
    ? "bg-accent-pink/10 border-accent-pink/25 text-accent-pink"
    : soon
      ? "bg-accent-yellow/10 border-accent-yellow/25 text-accent-yellow"
      : "bg-white/5 border-white/10 text-white/70";
  const Icon = overdue ? FiAlertTriangle : FiClock;

  return (
    <div role="status" className={`mt-6 w-full rounded-[20px] border px-4 py-3 flex items-start gap-3 ${tone}`}>
      <Icon size={16} className="shrink-0 mt-0.5" />
      <span className="font-raleway font-medium text-[13px] leading-5">{text}</span>
    </div>
  );
}
