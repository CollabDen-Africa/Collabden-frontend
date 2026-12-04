"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { FiSettings, FiAlertCircle, FiCheckCircle, FiLock } from "react-icons/fi";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useRoyalties } from "@/hooks/escrow/useRoyalties";
import { useAgreements } from "@/hooks/projects/useAgreements";
import { getFriendlyMessage } from "@/lib/error-messages";
import {
  APPROVAL_LABEL,
  APPROVAL_PILL,
  hasSignedLiveAgreement,
} from "@/lib/royalty-terms";
import type { RoyaltyApprovalStatus, RoyaltySplit } from "@/types/royalty.types";
import RoyaltySettingsView from "@/components/features/workspace/payments/payment-overview/RoyaltySettingsView";

const NO_SPLITS: RoyaltySplit[] = [];

const nameOf = (u: any, fallback: string) =>
  u?.displayName || u?.legalName || u?.email?.split("@")[0] || fallback;

function ApprovalPill({ status }: { status: RoyaltyApprovalStatus }) {
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold w-max ${APPROVAL_PILL[status]}`}>
      {APPROVAL_LABEL[status]}
    </span>
  );
}

/** The collaborator's own split: they accept or reject it here before they can sign any agreement. */
function MyRoyaltyTerms({
  projectId,
  split,
  signed,
}: {
  projectId: string;
  split: RoyaltySplit;
  signed: boolean;
}) {
  const { useRespondToRoyaltySplit } = useRoyalties();
  const respond = useRespondToRoyaltySplit();
  const [comment, setComment] = useState("");
  const [rejecting, setRejecting] = useState(false);

  const status = split.approvalStatus;
  const share = Number(split.royaltyShare) || 0;

  const send = async (decision: "ACCEPT" | "REJECT") => {
    try {
      await respond.mutateAsync({ projectId, decision, comment: decision === "REJECT" ? comment : undefined });
      setRejecting(false);
      setComment("");
    } catch {
      /* the mutation shows a friendly toast */
    }
  };

  return (
    <section className="w-full bg-black/10 border border-white/10 rounded-[30px] p-8 lg:p-[32px] flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h3 className="font-sans font-bold text-[16px] text-white">Your royalty terms</h3>
          <p className="font-sans text-[14px] text-white/60">
            The project owner has offered you <span className="text-primary-green font-bold">{share.toFixed(2)}%</span>
            {split.role ? <> as {split.role}</> : null}. You need to accept this before you can sign agreements on this project.
          </p>
        </div>
        <ApprovalPill status={status} />
      </div>

      {status === "REJECTED" && split.approvalComment && (
        <p className="text-[13px] text-white/60 italic">Your note: {split.approvalComment}</p>
      )}

      {signed ? (
        <div className="flex items-center gap-2 text-[13px] text-white/60">
          <FiLock size={14} />
          You&apos;ve already signed an agreement based on these terms, so your response can no longer be changed.
        </div>
      ) : rejecting ? (
        <div className="flex flex-col gap-3">
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder="Optional: tell the owner why (for example, the share you'd expect)"
            className="w-full bg-white/5 border border-white/10 rounded-2xl p-3 text-[14px] text-white placeholder:text-white/30 outline-none focus:border-white/30"
          />
          <div className="flex gap-2">
            <button
              onClick={() => setRejecting(false)}
              className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-white/70 text-[13px] font-semibold hover:bg-white/10"
            >
              Back
            </button>
            <button
              onClick={() => send("REJECT")}
              disabled={respond.isPending}
              className="px-4 py-2 rounded-full bg-accent-red/20 border border-accent-red/40 text-accent-red-alt text-[13px] font-semibold hover:bg-accent-red/30 disabled:opacity-50"
            >
              {respond.isPending ? "Sending…" : "Reject terms"}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {status !== "ACCEPTED" && (
            <Button
              onClick={() => send("ACCEPT")}
              disabled={respond.isPending}
              className="bg-primary-green hover:bg-accent-green-success rounded-full px-6 py-2.5"
            >
              {respond.isPending ? "Saving…" : "Accept terms"}
            </Button>
          )}
          {status !== "REJECTED" && (
            <button
              onClick={() => setRejecting(true)}
              className="px-5 py-2.5 rounded-full bg-white/5 border border-white/10 text-white/70 text-[14px] font-semibold hover:bg-white/10"
            >
              {status === "ACCEPTED" ? "Change to reject" : "Reject"}
            </button>
          )}
          {status === "ACCEPTED" && (
            <span className="flex items-center gap-2 text-[13px] text-primary-green">
              <FiCheckCircle size={14} /> You can now sign agreements on this project.
            </span>
          )}
        </div>
      )}
    </section>
  );
}

function RoyaltiesContent() {
  const { activeProject } = useWorkspace();
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);

  const projectId = activeProject?.id || "";
  const ownerId: string | undefined = activeProject?.owner?.id || (activeProject as any)?.ownerId;
  const isOwner = Boolean(user?.id && user.id === ownerId);

  const { useProjectRoyalties } = useRoyalties();
  const { data, isLoading, isError, error } = useProjectRoyalties(projectId);
  const { useProjectAgreements } = useAgreements(projectId);
  const { data: agreements } = useProjectAgreements();

  const saved: RoyaltySplit[] = Array.isArray(data?.splits) ? data!.splits : NO_SPLITS;
  const frozen = hasSignedLiveAgreement(agreements as any[]);
  const iHaveSigned = Boolean(
    (agreements as any[] | undefined)?.some(
      (a) => ["DRAFT", "PENDING_SIGNATURE", "SIGNED"].includes(a.status) && a.signatures?.some((s: any) => s.userId === user?.id),
    ),
  );
  const mySplit = !isOwner ? saved.find((s) => s.userId === user?.id) : undefined;

  const { rows, unallocated } = useMemo(() => {
    const collaborators: any[] = activeProject?.collaborators || [];
    const list = saved
      .filter((s) => s.userId !== ownerId && Number(s.royaltyShare) > 0)
      .map((s) => {
        const c = collaborators.find((x) => x.userId === s.userId || x.user?.id === s.userId);
        return {
          id: s.userId,
          name: nameOf(c?.user || s.user, "Unknown User"),
          role: (c?.role as string) || s.role || "Collaborator",
          share: Number(s.royaltyShare) || 0,
          status: s.approvalStatus,
          comment: s.approvalComment,
        };
      });
    const total = list.reduce((sum, r) => sum + r.share, 0);
    return { rows: list, unallocated: Math.max(0, 100 - total) };
  }, [saved, activeProject?.collaborators, ownerId]);

  // Owner view: signers with no split at all (they're in pendingAcceptanceFrom but not in rows)
  const unassigned = useMemo(() => {
    if (!data?.hasRoyalties) return [] as { id: string; name: string }[];
    const withSplit = new Set(saved.map((s) => s.userId));
    return (data.pendingAcceptanceFrom || [])
      .filter((id) => !withSplit.has(id))
      .map((id) => {
        const c: any = (activeProject?.collaborators as any[])?.find((x) => (x.userId || x.user?.id) === id);
        return { id, name: nameOf(c?.user, "A collaborator") };
      });
  }, [data, saved, activeProject?.collaborators]);

  if (!activeProject) {
    return <div className="py-20 text-center text-white/60">No project selected.</div>;
  }

  if (editing && isOwner) {
    return <RoyaltySettingsView onBack={() => setEditing(false)} />;
  }

  const owner = activeProject.owner as any;
  const pendingCount = rows.filter((r) => r.status !== "ACCEPTED").length + unassigned.length;

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">
      {mySplit && <MyRoyaltyTerms projectId={projectId} split={mySplit} signed={iHaveSigned} />}

      {!isOwner && data?.hasRoyalties && !mySplit && !isLoading && (
        <div className="w-full bg-accent-yellow/10 border border-accent-yellow/30 rounded-2xl p-4 flex items-start gap-3">
          <FiAlertCircle className="text-accent-yellow shrink-0 mt-0.5" size={18} />
          <span className="font-sans text-[14px] text-white/80">
            This project has royalty terms, but no share has been assigned to you yet. Ask the project owner to assign your share; you&apos;ll be able to sign agreements once you&apos;ve accepted it.
          </span>
        </div>
      )}

      <section className="w-full bg-black/10 rounded-[30px] p-8 lg:p-[40px_32px] flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-sans font-bold text-[18px] text-white">Master Royalties</h2>
            <p className="font-sans font-medium text-[14px] text-white/60">
              Streaming splits for this project. Anything not allocated goes to the project owner.
            </p>
          </div>
          {isOwner && (
            <Button
              variant="ghost"
              onClick={() => setEditing(true)}
              disabled={frozen}
              className="border border-white/10 hover:bg-white/10 rounded-full py-2.5 px-5 w-full sm:w-auto disabled:opacity-50"
              icon={frozen ? FiLock : FiSettings}
              iconPosition="left"
            >
              Royalty Settings
            </Button>
          )}
        </div>

        {isOwner && frozen && (
          <div className="w-full bg-white/5 border border-white/10 rounded-[20px] p-4 flex items-start gap-3">
            <FiLock className="text-white/60 shrink-0 mt-0.5" size={16} />
            <span className="font-sans text-[13px] text-white/70">
              Royalty terms are locked because an agreement on this project has signatures. To change them, cancel that agreement first (all parties must consent) from the{" "}
              <Link href="/workspace/agreements" className="text-primary-green hover:underline">Agreements tab</Link>.
            </span>
          </div>
        )}

        {isOwner && data?.hasRoyalties && !isLoading && (
          <div
            className={`w-full rounded-[20px] p-4 flex items-start gap-3 border ${
              pendingCount === 0 ? "bg-primary-green/10 border-primary-green/30" : "bg-accent-yellow/10 border-accent-yellow/30"
            }`}
          >
            {pendingCount === 0 ? (
              <FiCheckCircle className="text-primary-green shrink-0 mt-0.5" size={18} />
            ) : (
              <FiAlertCircle className="text-accent-yellow shrink-0 mt-0.5" size={18} />
            )}
            <span className="font-sans text-[14px] text-white/80">
              {pendingCount === 0
                ? "Everyone has accepted their royalty terms and can sign agreements."
                : `${pendingCount} collaborator${pendingCount === 1 ? " hasn't" : "s haven't"} accepted their terms yet. They can't sign agreements until they do. Changing a share sends it back for approval.`}
            </span>
          </div>
        )}

        {isError && (
          <div className="w-full bg-red-500/10 border border-red-500/30 rounded-[20px] p-4 flex items-start gap-3">
            <FiAlertCircle className="text-red-400 shrink-0 mt-0.5" size={18} />
            <span className="font-sans font-medium text-[14px] text-red-200">
              {getFriendlyMessage(error, "royalties.load")}
            </span>
          </div>
        )}

        {isLoading ? (
          <div className="py-10 flex items-center justify-center gap-3 text-white/50">
            <div className="w-5 h-5 rounded-full border-2 border-white/20 border-t-primary-green animate-spin" />
            Loading royalty splits...
          </div>
        ) : (
          !isError && (
            <div className="flex flex-col gap-4">
              {rows.map((r) => (
                <div key={r.id} className="flex flex-col gap-2 bg-white/5 border border-white/5 rounded-[20px] p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 md:gap-4 min-w-0">
                      <Avatar name={r.name} className="w-10 h-10 md:w-12 md:h-12 shrink-0" />
                      <div className="flex flex-col min-w-0 gap-1">
                        <h4 className="font-sans font-bold text-[14px] md:text-[16px] text-white truncate">{r.name}</h4>
                        <span className="font-sans text-[12px] md:text-[13px] text-white/60">{r.role}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="font-sans font-black text-[18px] md:text-[20px] text-primary-green">{r.share.toFixed(2)}%</span>
                      <ApprovalPill status={r.status} />
                    </div>
                  </div>
                  {isOwner && r.status === "REJECTED" && r.comment && (
                    <p className="text-[13px] text-white/60 italic pl-1">&quot;{r.comment}&quot;</p>
                  )}
                </div>
              ))}

              {isOwner &&
                unassigned.map((u) => (
                  <div key={u.id} className="flex items-center justify-between gap-4 bg-white/5 border border-dashed border-accent-yellow/30 rounded-[20px] p-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={u.name} className="w-10 h-10 shrink-0" />
                      <h4 className="font-sans font-bold text-[14px] text-white truncate">{u.name}</h4>
                    </div>
                    <span className="text-[12px] text-accent-yellow">No share assigned. They can&apos;t sign yet.</span>
                  </div>
                ))}

              {rows.length === 0 && (
                <p className="text-white/50 text-[14px]">
                  No royalty splits have been set yet, so all royalties go to the project owner.
                </p>
              )}

              {owner && (
                <div className="flex items-center justify-between gap-4 bg-white/5 border border-dashed border-white/10 rounded-[20px] p-4">
                  <div className="flex items-center gap-3 md:gap-4 min-w-0">
                    <Avatar name={nameOf(owner, "Project Owner")} className="w-10 h-10 md:w-12 md:h-12 shrink-0" />
                    <div className="flex flex-col min-w-0">
                      <h4 className="font-sans font-bold text-[14px] md:text-[16px] text-white truncate">{nameOf(owner, "Project Owner")}</h4>
                      <span className="font-sans text-[12px] md:text-[13px] text-white/60">Project Owner · receives the remainder</span>
                    </div>
                  </div>
                  <span className="font-sans font-black text-[18px] md:text-[20px] text-white/80 shrink-0">
                    {unallocated.toFixed(2)}%
                  </span>
                </div>
              )}
            </div>
          )
        )}
      </section>
    </div>
  );
}

export default function RoyaltiesPage() {
  return (
    <ErrorBoundary title="Royalties couldn't be displayed" message="Something went wrong while loading this tab. Your royalty splits haven't been changed. Please try again.">
      <RoyaltiesContent />
    </ErrorBoundary>
  );
}
