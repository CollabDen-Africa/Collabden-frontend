"use client";

import React, { useState } from "react";
import { createPortal } from "react-dom";
import { FiCheckCircle, FiX, FiAlertCircle } from "react-icons/fi";
import { useCompleteProject } from "@/hooks/projects/useCompleteProject";
import { getCompletionCheck, isProjectCompleted } from "@/lib/project-completion";

/**
 * Owner-only "Mark as completed" control for the workspace header.
 *   <CompleteProjectButton project={projectDetails} escrow={escrowData} isOwner={isOwner} />
 * Shows a "Completed" badge once done. When milestones are unpaid/disputed the button is disabled and the
 * reasons are shown on click, so the owner knows what is left.
 */
export default function CompleteProjectButton({
  project,
  escrow,
  isOwner,
  escrowLoading = false,
  className = "",
}: {
  project: any;
  escrow?: any;
  isOwner: boolean;
  /** True while escrow is still loading, so "not loaded yet" is never treated as "no escrow". */
  escrowLoading?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const mutation = useCompleteProject();

  if (isProjectCompleted(project)) {
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-full border border-primary-green/40 bg-primary-green/15 px-3 py-1.5 text-xs font-bold text-primary-green theme-light:text-[#2A6014]! ${className}`}>
        <FiCheckCircle size={14} /> Completed
      </span>
    );
  }
  if (!isOwner) return null;

  const check = getCompletionCheck(project, escrow, isOwner);

  const confirm = async () => {
    try {
      await mutation.mutateAsync(String(project.id));
      setOpen(false);
    } catch {
      /* global error toast handles the message */
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={escrowLoading}
        className={`disabled:opacity-50 disabled:cursor-wait inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
          check.canComplete
            ? "bg-primary-green text-white border-primary-green hover:brightness-110 active:scale-95"
            : "bg-white/5 text-text-muted-theme border-white/15 hover:bg-white/10"
        } ${className}`}
      >
        <FiCheckCircle size={14} /> {escrowLoading ? "Checking payments…" : "Mark as completed"}
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-999 flex items-center justify-center bg-black/70 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="complete-project-title"
            onClick={() => !mutation.isPending && setOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-white/10 bg-popover p-6 text-white shadow-2xl"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <h2 id="complete-project-title" className="text-lg font-bold">
                  {check.canComplete ? "Mark project as completed?" : "Not ready to complete yet"}
                </h2>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setOpen(false)}
                  className="rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <FiX size={18} />
                </button>
              </div>

              {check.canComplete ? (
                <div className="space-y-3 text-sm text-white/75 leading-relaxed">
                  <p>
                    {check.hasNoEscrow
                      ? "No payments are tied to this project. "
                      : "All milestones are paid. "}
                    Completing it will:
                  </p>
                  <ul className="list-disc space-y-1 pl-5">
                    <li>Lock the project as completed for everyone on it</li>
                    <li>Add it to the portfolio and completed-project count of every collaborator</li>
                    <li>Make it eligible for endorsements and testimonials</li>
                  </ul>
                  <p className="text-white/50">This can&amp;t be undone from the app.</p>
                </div>
              ) : (
                <div className="space-y-3 text-sm text-white/75">
                  <p className="flex items-start gap-2">
                    <FiAlertCircle className="mt-0.5 shrink-0 text-amber-400" size={16} />
                    <span>Finish these first:</span>
                  </p>
                  <ul className="list-disc space-y-1 pl-9">
                    {check.blockers.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  disabled={mutation.isPending}
                  className="rounded-full px-4 py-2 text-sm font-semibold text-white/70 hover:bg-white/10 cursor-pointer"
                >
                  {check.canComplete ? "Cancel" : "Close"}
                </button>
                {check.canComplete && (
                  <button
                    type="button"
                    onClick={confirm}
                    disabled={mutation.isPending}
                    className="rounded-full bg-primary-green px-5 py-2 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60 cursor-pointer"
                  >
                    {mutation.isPending ? "Completing…" : "Yes, complete project"}
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
