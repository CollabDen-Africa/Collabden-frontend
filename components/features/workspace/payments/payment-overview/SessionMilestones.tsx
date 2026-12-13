"use client";
import { useState } from "react";
import { FiCheckCircle, FiClock, FiLock, FiAlertTriangle, FiLoader, FiPauseCircle, FiCalendar } from "react-icons/fi";
import Button from "@/components/ui/Button";
import DatePicker from "@/components/ui/DatePicker";
import { useMoveMilestoneDueDate } from "@/hooks/escrow/useMoveMilestoneDueDate";
import { getFriendlyMessage } from "@/lib/error-messages";
import DeadlineBadge from "@/components/ui/DeadlineBadge";
import { getDeadlineInfo } from "@/lib/deadline";
import { formatMoney } from "@/lib/format-money";

interface SessionMilestonesProps {
  currencySymbol?: string;
  milestones?: any[];
  /** Escrow.status: before funding, nothing is "locked" yet */
  escrowStatus?: string | null;
  /** Only the owner can move a due date */
  isOwner?: boolean;
  projectId?: string;
}

// The backend only lets the owner move a date while the milestone is still open on a funded escrow
const canMoveDate = (m: any, escrowStatus?: string | null) =>
  ["FUNDED", "LOCKED"].includes(escrowStatus || "") && ["PENDING", "IN_PROGRESS"].includes(m.status);

const STATUS = {
  released: { label: "Funds Released", colorClass: "text-primary-green", dot: "bg-primary-green", icon: FiCheckCircle, bgBadge: "bg-primary-green/10", borderBadge: "border-primary-green/20" },
  review: { label: "Awaiting Sign-off", colorClass: "text-accent-yellow", dot: "bg-accent-yellow", icon: FiClock, bgBadge: "bg-accent-yellow/10", borderBadge: "border-accent-yellow/20" },
  disputed: { label: "Disputed", colorClass: "text-accent-pink", dot: "bg-accent-pink", icon: FiAlertTriangle, bgBadge: "bg-accent-pink/10", borderBadge: "border-accent-pink/20" },
  progress: { label: "In Progress", colorClass: "text-secondary-blue", dot: "bg-secondary-blue", icon: FiLoader, bgBadge: "bg-primary-blue/10", borderBadge: "border-primary-blue/20" },
  approved: { label: "Approved", colorClass: "text-primary-green", dot: "bg-primary-green", icon: FiCheckCircle, bgBadge: "bg-primary-green/10", borderBadge: "border-primary-green/20" },
  locked: { label: "Locked in Escrow", colorClass: "text-white/60", dot: "bg-white/60", icon: FiLock, bgBadge: "bg-white/5", borderBadge: "border-white/10" },
  unfunded: { label: "Awaiting Funding", colorClass: "text-white/60", dot: "bg-white/40", icon: FiPauseCircle, bgBadge: "bg-white/5", borderBadge: "border-white/10" },
};

function getStatusConfig(status: string, escrowStatus?: string | null) {
  switch (status) {
    case "PAYMENT_RELEASED": return STATUS.released;
    case "AWAITING_REVIEW":
    case "SUBMITTED": return STATUS.review;
    case "DISPUTED": return STATUS.disputed;
    case "IN_PROGRESS": return STATUS.progress;
    case "APPROVED": return STATUS.approved;
    default:
      // PENDING: money is only locked once the escrow itself is funded
      return escrowStatus === "PENDING_FUNDING" || !escrowStatus ? STATUS.unfunded : STATUS.locked;
  }
}

/**
 * Read-only milestone cards. Approving and disputing happen in the Milestone Reviews panel above
 * (one place, one dialog), so this list no longer carries its own dispute button.
 */
export default function SessionMilestones({ currencySymbol = "₦", milestones = [], escrowStatus, isOwner = false, projectId = "" }: SessionMilestonesProps) {
  const moveMutation = useMoveMilestoneDueDate();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!milestones.length) return null;

  const startEdit = (m: any) => {
    setError(null);
    setDraft(m.dueDate ? new Date(m.dueDate) : null);
    setEditingId(m.id);
  };
  const cancelEdit = () => {
    setEditingId(null);
    setError(null);
  };
  const saveDate = (m: any) => {
    if (!draft) return;
    setError(null);
    moveMutation.mutate(
      { projectId, milestoneId: m.id, dueDate: draft.toISOString() },
      {
        onSuccess: () => setEditingId(null),
        onError: (err) => setError(getFriendlyMessage(err, "escrow.moveDueDate")),
      }
    );
  };

  return (
    <div className="w-full flex flex-col gap-4 mt-10">
      <div>
        <h2 className="font-raleway font-semibold text-[18px] md:text-[20px] text-white">Session Milestones</h2>
        <p className="font-raleway text-[14px] md:text-[16px] text-text-muted">Track production milestones and escrow release status.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5 w-full">
        {milestones.map((milestone) => {
          const config = getStatusConfig(milestone.status, escrowStatus);
          const Icon = config.icon;
          const released = milestone.status === "PAYMENT_RELEASED";
          const formattedDate = milestone.dueDate
            ? new Date(milestone.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
            : "TBD";
          // A finished milestone is never "overdue"
          const deadline = released ? null : getDeadlineInfo(milestone.dueDate);
          const count = milestone.collaborators?.length ?? 0;

          return (
            <div key={milestone.id} className="bg-black/15 border border-white/5 rounded-[30px] p-5 md:p-6 flex flex-col gap-4 backdrop-blur-md min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className={`w-2 h-2 rounded-full shrink-0 ${config.dot}`} />
                <h4 className="font-raleway font-semibold text-[16px] md:text-[17px] text-white break-words min-w-0">{milestone.title}</h4>
              </div>

              <div className={`mt-auto w-max max-w-full px-3 py-1.5 rounded-full border flex items-center gap-1.5 ${config.bgBadge} ${config.borderBadge}`}>
                <Icon size={12} className={config.colorClass} />
                <span className={`font-raleway font-medium text-[13px] ${config.colorClass}`}>{config.label}</span>
              </div>

              <div className="flex flex-col gap-2">
                <span className="font-raleway font-bold text-[22px] md:text-[25px] text-white break-all">
                  {formatMoney(milestone.amount, currencySymbol)}
                </span>
                {count > 1 && (
                  <span className="font-raleway text-[12px] text-white/60">each, × {count} collaborators</span>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-raleway text-[13px] text-white/60">Deadline: {formattedDate}</span>
                  {deadline && <DeadlineBadge info={deadline} />}
                </div>

                {isOwner && projectId && canMoveDate(milestone, escrowStatus) && (
                  editingId === milestone.id ? (
                    <div className="flex flex-col gap-2 mt-1">
                      <DatePicker selectedDate={draft} onSelect={setDraft} minDate={new Date()} dropdownMode="inline" />
                      {error && <span className="font-raleway text-[12px] text-accent-pink">{error}</span>}
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          onClick={cancelEdit}
                          disabled={moveMutation.isPending}
                          className="rounded-full border border-white/10 hover:bg-white/5 px-4 h-9"
                        >
                          Cancel
                        </Button>
                        <Button
                          variant="primary"
                          onClick={() => saveDate(milestone)}
                          disabled={!draft || moveMutation.isPending}
                          className="rounded-full px-4 h-9 disabled:opacity-50"
                        >
                          {moveMutation.isPending ? "Saving..." : "Save date"}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => startEdit(milestone)}
                      className="mt-1 w-max inline-flex items-center gap-1.5 font-raleway font-semibold text-[12px] text-primary-green hover:underline"
                    >
                      <FiCalendar size={12} /> Move due date
                    </button>
                  )
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
