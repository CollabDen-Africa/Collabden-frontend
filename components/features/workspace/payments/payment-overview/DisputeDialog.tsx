"use client";
import { useEffect, useState } from "react";
import { FiAlertTriangle, FiX } from "react-icons/fi";
import Button from "@/components/ui/Button";
import ModalPortal from "./ModalPortal";
import { MIN_DISPUTE_REASON_LENGTH } from "@/lib/milestone-disputes";

interface DisputeDialogProps {
  open: boolean;
  milestoneTitle: string;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

export default function DisputeDialog({
  open,
  milestoneTitle,
  isSubmitting = false,
  onClose,
  onSubmit,
}: DisputeDialogProps) {
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !isSubmitting && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, isSubmitting, onClose]);

  if (!open) return null;

  const trimmed = reason.trim();
  const remaining = MIN_DISPUTE_REASON_LENGTH - trimmed.length;
  const valid = remaining <= 0;

  return (
    <ModalPortal>
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-[3px]"
      onClick={() => !isSubmitting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dispute-dialog-title"
    >
      <div
        className="w-full max-w-md bg-black/80 border border-white/10 rounded-[24px] p-6 flex flex-col gap-4 backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[10px] bg-accent-pink/15 flex items-center justify-center shrink-0">
              <FiAlertTriangle className="text-accent-pink" size={16} />
            </div>
            <h3 id="dispute-dialog-title" className="font-raleway font-bold text-[16px] text-white">
              Raise a dispute
            </h3>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close"
            className="text-white/50 hover:text-white transition-colors disabled:opacity-40"
          >
            <FiX size={18} />
          </button>
        </div>

        <p className="font-raleway text-[13px] leading-5 text-text-muted">
          You&apos;re disputing <span className="text-white font-semibold">{milestoneTitle}</span>. Payment for this
          milestone is frozen and auto-release stops until an admin reviews the evidence and the agreement. Everyone on
          the milestone will be notified.
        </p>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="dispute-reason" className="font-raleway font-semibold text-[13px] text-white/70">
            What went wrong?
          </label>
          <textarea
            id="dispute-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={isSubmitting}
            maxLength={1000}
            placeholder="e.g. The delivered mix doesn't match the agreed BPM and the vocals are missing."
            className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-[13px] text-white placeholder:text-white/30 outline-none focus:border-white/25 transition-colors resize-none h-28"
          />
          <span className={`font-raleway text-[11px] ${valid ? "text-white/40" : "text-accent-yellow"}`}>
            {valid ? `${trimmed.length}/1000` : `${remaining} more character${remaining === 1 ? "" : "s"} needed`}
          </span>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-1">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-full border border-white/10 hover:bg-white/5 px-6"
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => onSubmit(trimmed)}
            disabled={!valid || isSubmitting}
            className="rounded-full px-6 shadow-btn-primary disabled:opacity-50"
          >
            {isSubmitting ? "Submitting..." : "Submit dispute"}
          </Button>
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}
