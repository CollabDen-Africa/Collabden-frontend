/**
 * Royalty terms:
 * Once a project has at least one royalty split, every collaborator must accept their own  split before signing any agreement. The owner sets the terms, so they never respond.
 */

import type {
  RoyaltyApprovalStatus,
  RoyaltyBlocker,
  RoyaltySettingsResponse,
} from "@/types/royalty.types";

export const LIVE_AGREEMENT_STATUSES = ["DRAFT", "PENDING_SIGNATURE", "SIGNED"];

type AgreementLike = { status: string; signatures?: unknown[] | null };

/** Royalty terms are frozen while any live agreement carries signatures. */
export const hasSignedLiveAgreement = (agreements?: AgreementLike[] | null): boolean =>
  (agreements || []).some(
    (a) => LIVE_AGREEMENT_STATUSES.includes(a.status) && (a.signatures?.length ?? 0) > 0,
  );

/**
 * Why this person can't sign yet, or null when they can. The owner is always exempt.
 * With no royalty data (still loading, or the request failed) nothing is blocked here:
 * the backend enforces the rule anyway.
 */
export const getRoyaltySigningBlocker = (params: {
  royalties?: RoyaltySettingsResponse | null;
  userId?: string | null;
  ownerId?: string | null;
}): RoyaltyBlocker | null => {
  const { royalties, userId, ownerId } = params;
  if (!royalties?.hasRoyalties || !userId || userId === ownerId) return null;
  const split = royalties.splits.find((s) => s.userId === userId);
  if (!split) return "unassigned";
  if (split.approvalStatus === "ACCEPTED") return null;
  return split.approvalStatus === "REJECTED" ? "rejected" : "pending";
};

export const APPROVAL_LABEL: Record<RoyaltyApprovalStatus, string> = {
  PENDING: "Awaiting response",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
};

export const APPROVAL_PILL: Record<RoyaltyApprovalStatus, string> = {
  PENDING: "bg-accent-yellow/15 border border-accent-yellow/40 text-accent-yellow",
  ACCEPTED: "bg-primary-green/15 border border-primary-green/40 text-primary-green",
  REJECTED: "bg-accent-red/10 border border-accent-red/30 text-accent-red-alt",
};
