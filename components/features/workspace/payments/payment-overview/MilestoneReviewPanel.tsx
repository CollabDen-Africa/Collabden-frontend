"use client";
import { useMemo, useState } from "react";
import { FiAlertTriangle, FiCheck, FiClock, FiExternalLink, FiFile, FiSend, FiShield } from "react-icons/fi";
import Button from "@/components/ui/Button";
import { useEscrow } from "@/hooks/escrow/useEscrow";
import DisputeDialog from "./DisputeDialog";
import EvidenceDialog from "./EvidenceDialog";
import type { EscrowActivityView, EscrowMilestoneView, MilestoneEvidence, WorkspaceFileRef } from "@/types/dispute.types";
import {
  canApproveMilestone,
  canRaiseDispute,
  canSubmitEvidence,
  hasEvidence,
  parseWorkspaceRef,
  safeHref,
  getDisputeInfo,
  needsAttention,
  reviewTimeLeft,
  userDisplayName,
} from "@/lib/milestone-disputes";

interface MilestoneReviewPanelProps {
  projectId: string;
  currencySymbol: string;
  milestones: EscrowMilestoneView[];
  activities?: EscrowActivityView[];
  isOwner: boolean;
  userId?: string;
  /** Escrow.status — evidence can only be submitted while LOCKED */
  escrowStatus?: string | null;
  /** Project files (from project detail) used to attach and to resolve workspace-file references */
  workspaceFiles?: WorkspaceFileRef[];
}

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";

/**
 * Shows milestones that need a decision: under review (approve / dispute),
 * disputed (frozen, waiting for admin) and previously ruled on (resolution).
 * Renders nothing when there is nothing to act on.
 */
export default function MilestoneReviewPanel({
  projectId,
  currencySymbol,
  milestones,
  activities = [],
  isOwner,
  userId,
  escrowStatus,
  workspaceFiles = [],
}: MilestoneReviewPanelProps) {
  const { useRaiseMilestoneDispute, useApproveMilestone, useSubmitMilestoneEvidence } = useEscrow();
  const submitMutation = useSubmitMilestoneEvidence();
  const disputeMutation = useRaiseMilestoneDispute();
  const approveMutation = useApproveMilestone();

  const [disputeTarget, setDisputeTarget] = useState<EscrowMilestoneView | null>(null);
  const [evidenceTarget, setEvidenceTarget] = useState<EscrowMilestoneView | null>(null);
  const [confirmApproveId, setConfirmApproveId] = useState<string | null>(null);

  const rows = useMemo(
    () => milestones.filter((m) => needsAttention(m) || canSubmitEvidence(m, userId, escrowStatus)),
    [milestones, userId, escrowStatus]
  );
  if (rows.length === 0) return null;

  const money = (v: number | string) => `${currencySymbol}${Number(v).toLocaleString()}`;

  const submitDispute = (reason: string) => {
    if (!disputeTarget) return;
    disputeMutation.mutate(
      { projectId, milestoneId: disputeTarget.id, reason },
      { onSuccess: () => setDisputeTarget(null) } // on error the dialog stays open and the global handler toasts
    );
  };

  const submitEvidence = (evidence: MilestoneEvidence) => {
    if (!evidenceTarget) return;
    submitMutation.mutate(
      { projectId, milestoneId: evidenceTarget.id, payload: { evidence } },
      { onSuccess: () => setEvidenceTarget(null) } // on error the dialog stays open and the global handler toasts
    );
  };

  const approve = (m: EscrowMilestoneView) =>
    approveMutation.mutate(
      { projectId, milestoneId: m.id },
      { onSettled: () => setConfirmApproveId(null) }
    );

  return (
    <div className="w-full bg-black/15 border border-white/5 rounded-[30px] p-6 md:p-8 mt-8 flex flex-col gap-5 backdrop-blur-md">
      <div className="flex flex-col gap-1">
        <h2 className="font-raleway font-medium text-[17px] text-white">Milestone Reviews &amp; Disputes</h2>
        <p className="font-raleway text-[13px] text-text-muted">
          Approve delivered work, or raise a dispute if something isn&apos;t right.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {rows.map((m) => {
          const info = getDisputeInfo(m, activities);
          const timeLeft = reviewTimeLeft(m);
          const count = m.collaborators?.length ?? 0;
          const names = (m.collaborators ?? []).map((c) => userDisplayName(c.user)).join(", ");
          const showApprove = canApproveMilestone(m, isOwner);
          const showDispute = canRaiseDispute(m, userId, isOwner);
          const confirming = confirmApproveId === m.id;
          const showSubmit = canSubmitEvidence(m, userId, escrowStatus);
          const evidence = m.evidence as Partial<MilestoneEvidence> | null | undefined;
          const showEvidence = hasEvidence(evidence) && m.status !== "PENDING";

          return (
            <div
              key={m.id}
              className={`rounded-[20px] p-5 flex flex-col gap-4 border ${
                info.open ? "bg-accent-pink/5 border-accent-pink/20" : "bg-white/5 border-white/5"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex flex-col gap-1 min-w-0">
                  <h3 className="font-raleway font-bold text-[15px] text-white break-words">{m.title}</h3>
                  <span className="font-raleway text-[12px] text-text-muted">
                    {money(m.amount)}
                    {count > 1 ? ` each × ${count}` : ""}
                    {names ? ` · ${names}` : ""}
                  </span>
                </div>

                {info.open ? (
                  <span className="self-start shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border bg-accent-pink/10 border-accent-pink/25 text-accent-pink font-raleway font-semibold text-[12px]">
                    <FiAlertTriangle size={12} /> Disputed
                  </span>
                ) : m.status === "PAYMENT_RELEASED" ? (
                  <span className="self-start shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border bg-primary-green/10 border-primary-green/20 text-primary-green font-raleway font-semibold text-[12px]">
                    <FiCheck size={12} /> Released
                  </span>
                ) : m.status === "PENDING" ? (
                  <span className="self-start shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border bg-white/5 border-white/10 text-white/60 font-raleway font-semibold text-[12px]">
                    {info.resolved ? "Resubmission needed" : "Not submitted"}
                  </span>
                ) : (
                  <span className="self-start shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border bg-accent-yellow/10 border-accent-yellow/20 text-accent-yellow font-raleway font-semibold text-[12px]">
                    <FiClock size={12} /> Awaiting review
                  </span>
                )}
              </div>

              {timeLeft && (
                <span className="font-raleway text-[12px] text-text-muted">
                  {timeLeft}
                  {m.reviewDeadline ? ` (${fmtDate(m.reviewDeadline)})` : ""}
                </span>
              )}

              {showEvidence && (
                <div className="flex flex-col gap-2 border-t border-white/5 pt-3">
                  <span className="font-raleway font-semibold text-[11px] uppercase tracking-[0.5px] text-text-muted">
                    Submitted work{m.submittedAt ? ` · ${fmtDate(m.submittedAt)}` : ""}
                  </span>
                  {(evidence?.files ?? []).map((ref) => {
                    const id = parseWorkspaceRef(ref);
                    if (!id) return null;
                    const file = workspaceFiles.find((f) => f.id === id);
                    const href = file?.url ? safeHref(file.url) : null;
                    return href ? (
                      <a
                        key={ref}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="inline-flex items-center gap-2 min-w-0 font-raleway text-[13px] text-primary-green hover:underline"
                      >
                        <FiFile size={13} className="shrink-0" />
                        <span className="truncate">{file?.name}</span>
                        <span className="shrink-0 text-white/40 text-[11px]">Workspace file</span>
                      </a>
                    ) : (
                      <span key={ref} className="inline-flex items-center gap-2 font-raleway text-[13px] text-white/50">
                        <FiFile size={13} className="shrink-0" />
                        {file?.name ?? "A workspace file that's no longer available"}
                      </span>
                    );
                  })}
                  {[...(evidence?.links ?? []), ...(evidence?.files ?? []).filter((u) => !parseWorkspaceRef(u)), ...(evidence?.documents ?? [])].map((u) => {
                    const href = safeHref(u);
                    return href ? (
                      <a
                        key={u}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="inline-flex items-center gap-2 min-w-0 font-raleway text-[13px] text-primary-green hover:underline"
                      >
                        <FiExternalLink size={13} className="shrink-0" />
                        <span className="truncate">{u}</span>
                      </a>
                    ) : (
                      <span key={u} className="font-raleway text-[13px] text-white/60 break-all">{u}</span>
                    );
                  })}
                  {evidence?.comment && (
                    <p className="font-raleway text-[13px] leading-5 text-white/80 whitespace-pre-wrap break-words">
                      {evidence.comment}
                    </p>
                  )}
                </div>
              )}

              {(info.open || info.resolved) && (
                <div className="flex flex-col gap-3 border-t border-white/5 pt-3">
                  {info.reason && (
                    <div className="flex flex-col gap-1">
                      <span className="font-raleway font-semibold text-[11px] uppercase tracking-[0.5px] text-text-muted">
                        {info.open ? "Dispute reason" : "Previous dispute"}
                        {info.raisedByName ? ` · raised by ${info.raisedByName}` : ""}
                        {info.raisedAt ? ` · ${fmtDate(info.raisedAt)}` : ""}
                      </span>
                      <p className="font-raleway text-[13px] leading-5 text-white/80 whitespace-pre-wrap break-words">
                        {info.reason}
                      </p>
                    </div>
                  )}

                  {info.open && (
                    <div className="flex items-start gap-2 text-text-muted">
                      <FiShield size={14} className="mt-0.5 shrink-0" />
                      <p className="font-raleway text-[12px] leading-5">
                        Payment is frozen and won&apos;t auto-release. An admin will review the submitted evidence and
                        the signed agreement, then either release payment or send the milestone back for
                        resubmission.
                      </p>
                    </div>
                  )}

                  {info.resolved && info.resolution && (
                    <div className="bg-black/20 border border-white/5 rounded-xl p-3 flex flex-col gap-1">
                      <span className="font-raleway font-semibold text-[11px] uppercase tracking-[0.5px] text-text-muted">
                        Admin decision
                      </span>
                      <p className="font-raleway text-[13px] leading-5 text-white/80 whitespace-pre-wrap break-words">
                        {info.resolution}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {(showApprove || showDispute || showSubmit) && (
                <div className="flex flex-col sm:flex-row sm:justify-end gap-3">
                  {showSubmit && (
                    <Button
                      variant="primary"
                      onClick={() => setEvidenceTarget(m)}
                      className="rounded-full px-5 h-10 shadow-btn-primary"
                      icon={FiSend}
                      iconPosition="left"
                    >
                      {info.resolved ? "Resubmit for review" : "Submit for review"}
                    </Button>
                  )}

                  {showDispute && (
                    <button
                      onClick={() => setDisputeTarget(m)}
                      disabled={approveMutation.isPending}
                      className="flex items-center justify-center gap-2 h-10 px-5 rounded-full bg-accent-pink/10 border border-accent-pink/20 hover:bg-accent-pink/20 transition-colors disabled:opacity-50"
                    >
                      <FiAlertTriangle size={14} className="text-accent-pink" />
                      <span className="font-raleway font-bold text-[13px] text-accent-pink">Raise dispute</span>
                    </button>
                  )}

                  {showApprove &&
                    (confirming ? (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          onClick={() => setConfirmApproveId(null)}
                          disabled={approveMutation.isPending}
                          className="rounded-full border border-white/10 hover:bg-white/5 px-5 h-10"
                        >
                          Not yet
                        </Button>
                        <Button
                          variant="primary"
                          onClick={() => approve(m)}
                          disabled={approveMutation.isPending}
                          className="rounded-full px-5 h-10 shadow-btn-primary disabled:opacity-50"
                        >
                          {approveMutation.isPending
                            ? "Releasing..."
                            : `Release ${money(Number(m.amount) * Math.max(count, 1))}`}
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="primary"
                        onClick={() => setConfirmApproveId(m.id)}
                        disabled={disputeMutation.isPending}
                        className="rounded-full px-5 h-10 shadow-btn-primary"
                        icon={FiCheck}
                        iconPosition="left"
                      >
                        Approve &amp; release
                      </Button>
                    ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <EvidenceDialog
        open={!!evidenceTarget}
        milestoneTitle={evidenceTarget?.title ?? ""}
        isResubmission={!!evidenceTarget?.disputeResolution}
        isSubmitting={submitMutation.isPending}
        workspaceFiles={workspaceFiles}
        onClose={() => setEvidenceTarget(null)}
        onSubmit={submitEvidence}
      />

      <DisputeDialog
        open={!!disputeTarget}
        milestoneTitle={disputeTarget?.title ?? ""}
        isSubmitting={disputeMutation.isPending}
        onClose={() => setDisputeTarget(null)}
        onSubmit={submitDispute}
      />
    </div>
  );
}
