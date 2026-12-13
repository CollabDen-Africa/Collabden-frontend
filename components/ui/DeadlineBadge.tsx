import React from "react";
import { HiLightningBolt, HiExclamationCircle } from "react-icons/hi";
import type { DeadlineInfo } from "@/lib/deadline";

/**
 * Pill for "due soon" / "overdue". Fixed dark-tinted colours on purpose: it sits on top of cover images,
 * so it must read the same in every theme. Renders nothing when there is nothing to warn about.
 */
export default function DeadlineBadge({
  info,
  compact = false,
  className = "",
}: {
  info: DeadlineInfo;
  /** icon only below the sm breakpoint (list card on phones) */
  compact?: boolean;
  className?: string;
}) {
  if (info.state !== "soon" && info.state !== "overdue") return null;
  const overdue = info.state === "overdue";
  const Icon = overdue ? HiExclamationCircle : HiLightningBolt;
  return (
    <div
      title={info.label || undefined}
      className={`backdrop-blur-sm text-[10px] font-medium rounded-full flex items-center gap-1 ${
        overdue ? "bg-[#3A0B0B]/85 text-[#FF8A8A]" : "bg-[#2A1E08]/85 text-[#FBBC04]"
      } ${compact ? "w-5 h-5 sm:w-auto sm:h-auto justify-center sm:px-2 sm:py-0.5" : "px-2 py-0.5"} ${className}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span className={compact ? "hidden sm:inline" : ""}>{info.label}</span>
    </div>
  );
}
