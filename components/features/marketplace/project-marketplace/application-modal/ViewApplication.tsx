"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { HiX, HiOutlinePaperClip, HiCheck } from "react-icons/hi";
import { useProjects } from "@/hooks/projects/useProjects";
import { applicationStage, applicationStatusStyle, safeExternalUrl } from "@/lib/application-status";

/**
 * Application receipt. `application` shape:
 *  { projectTitle, role, dateApplied, status, pitch?, portfolio?, projectId?, rawId?, id?, rawStatus? }
 */
export function ViewApplicationModal({ isOpen, onClose, application, onCancelled }: any) {
  const { useCancelApplication } = useProjects();
  const { mutate: cancelApp, isPending: isCancelling } = useCancelApplication();
  const [confirmCancel, setConfirmCancel] = useState(false);

  useEffect(() => {
    setConfirmCancel(false);
  }, [application?.id, application?.rawId, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !isCancelling && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen, isCancelling, onClose]);

  if (!isOpen || !application || typeof document === "undefined") return null;

  const stage = applicationStage(application.rawStatus ?? application.status);
  const style = applicationStatusStyle(application.rawStatus ?? application.status);
  const StatusIcon = style.icon;
  const canCancel = stage === "review";
  const portfolioUrl = safeExternalUrl(application.portfolio);

  // Timeline: Submitted -> Under review -> Decision
  const decisionDone = stage === "accepted" || stage === "declined" || stage === "cancelled";
  const steps = [
    { label: "Submitted", done: true },
    { label: "Under review", done: stage !== "submitted" },
    {
      label: stage === "accepted" ? "Accepted" : stage === "declined" ? "Declined" : stage === "cancelled" ? "Cancelled" : "Decision",
      done: decisionDone,
      tone: stage === "accepted" ? "ok" : stage === "declined" ? "bad" : "neutral",
    },
  ] as { label: string; done: boolean; tone?: string }[];

  const handleCancel = () => {
    const appId = application.rawId || application.id;
    if (!appId) return;
    cancelApp(appId, {
      onSuccess: () => {
        onCancelled?.();
        onClose();
      },
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-999 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="application-title"
      onClick={() => !isCancelling && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex flex-col w-full sm:max-w-xl max-h-[92vh] bg-popover border border-white/10 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 sm:px-8 pt-6 sm:pt-7 pb-5 border-b border-white/10">
          <div className="flex flex-col gap-2 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-[12px] font-semibold text-text-muted-theme uppercase tracking-[0.7px]">Application receipt</span>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold ${style.pill} ${style.text}`}>
                <StatusIcon className="w-3.5 h-3.5" />
                {style.label}
              </span>
            </div>
            <h3 id="application-title" className="text-[20px] font-bold text-foreground leading-tight wrap-break-word">
              {application.projectTitle}
            </h3>
            <p className="text-[13px] text-text-muted-theme">
              Applied for <strong className="text-foreground/80 font-semibold">{application.role}</strong>
              {application.dateApplied ? <> on {application.dateApplied}</> : null}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-text-muted-theme hover:text-foreground hover:bg-white/10 transition-colors cursor-pointer"
          >
            <HiX size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col gap-6 px-6 sm:px-8 py-6 overflow-y-auto custom-scrollbar">
          {/* Progress */}
          <ol className="flex items-start w-full" aria-label="Application progress">
            {steps.map((step, i) => (
              <li key={step.label} className="flex-1 flex flex-col items-center gap-2 relative">
                {i > 0 && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-3.5 right-1/2 w-full h-0.5 -translate-y-1/2 ${step.done ? "bg-primary-green" : "bg-white/15"}`}
                  />
                )}
                <span
                  className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold border-2 ${
                    step.done
                      ? step.tone === "bad"
                        ? "bg-accent-red border-accent-red text-white"
                        : step.tone === "neutral"
                          ? "bg-text-muted-theme border-text-muted-theme text-background"
                          : "bg-primary-green border-primary-green text-black theme-light:text-white"
                      : "bg-transparent border-white/25 text-text-muted-theme"
                  }`}
                >
                  {step.done ? <HiCheck size={14} /> : i + 1}
                </span>
                <span className={`text-[11px] sm:text-xs font-semibold text-center ${step.done ? "text-foreground" : "text-text-muted-theme"}`}>{step.label}</span>
              </li>
            ))}
          </ol>

          <section>
            <h4 className="text-[14px] font-bold text-foreground mb-2.5">Introduction</h4>
            <div className="bg-card-glass-dark border border-white/10 rounded-2xl p-4 sm:p-5">
              <p className="text-[14px] text-foreground/80 leading-relaxed whitespace-pre-wrap wrap-break-word">
                {application.pitch || "No introduction provided."}
              </p>
            </div>
          </section>

          <section>
            <h4 className="text-[14px] font-bold text-foreground mb-2.5">Portfolio</h4>
            <div className="bg-card-glass-dark border border-white/10 rounded-2xl p-4 sm:p-5">
              {portfolioUrl ? (
                <a href={portfolioUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 group">
                  <span className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                    <HiOutlinePaperClip className="text-text-muted-theme w-4.5 h-4.5" />
                  </span>
                  <span className="text-[14px] text-sky-300 theme-light:text-[#1D4ED8]! group-hover:underline font-medium break-all">{portfolioUrl}</span>
                </a>
              ) : (
                <span className="text-[14px] text-text-muted-theme">No link attached.</span>
              )}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 px-6 sm:px-8 py-4 border-t border-white/10">
          <div className="flex items-center gap-2">
            {canCancel &&
              (confirmCancel ? (
                <>
                  <span className="text-xs text-text-muted-theme">Withdraw this application?</span>
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={isCancelling}
                    className="py-2 px-4 rounded-full bg-accent-red text-white text-xs font-semibold hover:brightness-110 disabled:opacity-50 cursor-pointer"
                  >
                    {isCancelling ? "Cancelling…" : "Yes, cancel"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(false)}
                    disabled={isCancelling}
                    className="py-2 px-3 rounded-full text-xs font-semibold text-text-muted-theme hover:bg-white/10 cursor-pointer"
                  >
                    Keep it
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmCancel(true)}
                  className="py-2 px-4 border border-accent-red/40 text-accent-red theme-light:text-[#B91C1C]! hover:bg-accent-red/10 transition-colors rounded-full text-xs font-semibold cursor-pointer"
                >
                  Cancel application
                </button>
              ))}
          </div>

          <div className="flex items-center gap-2 sm:justify-end">
            {stage === "accepted" && application.projectId && (
              <Link
                href={`/workspace?projectId=${application.projectId}`}
                className="py-2.5 px-6 rounded-full bg-primary-green text-black theme-light:text-white text-sm font-semibold hover:brightness-110 transition-all"
              >
                Open project
              </Link>
            )}
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-6 rounded-full border border-white/15 text-sm font-semibold text-foreground/80 hover:bg-white/10 transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
