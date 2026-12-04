import type {
  DisputeInfo,
  MilestoneEvidence,
  EscrowActivityView,
  EscrowMilestoneView,
  MilestoneUserRef,
} from "@/types/dispute.types";

/** Backend only allows disputes while a milestone is under review. */
export const DISPUTABLE_STATUSES = ["AWAITING_REVIEW", "SUBMITTED"] as const;
export const MIN_DISPUTE_REASON_LENGTH = 10; // matches disputeMilestoneSchema

export const userDisplayName = (u?: MilestoneUserRef | null): string => {
  if (!u) return "A team member";
  const full = [u.firstName, u.lastName].filter(Boolean).join(" ");
  return u.displayName || full || u.email?.split("@")[0] || "A team member";
};

export const isUnderReview = (m: EscrowMilestoneView) =>
  (DISPUTABLE_STATUSES as readonly string[]).includes(m.status);

export const isAssignedTo = (m: EscrowMilestoneView, userId?: string | null) =>
  !!userId && !!m.collaborators?.some((c) => c.userId === userId);

/** Owner or an assigned collaborator, while the milestone is under review. */
export const canRaiseDispute = (
  m: EscrowMilestoneView,
  userId: string | undefined | null,
  isOwner: boolean
) => isUnderReview(m) && (isOwner || isAssignedTo(m, userId));

/** Only the owner can release payment. */
export const canApproveMilestone = (m: EscrowMilestoneView, isOwner: boolean) =>
  isOwner && m.status === "AWAITING_REVIEW";

export function getDisputeInfo(
  m: EscrowMilestoneView,
  activities: EscrowActivityView[] = []
): DisputeInfo {
  // The milestone row doesn't store who raised it, so read it from the audit log.
  const event = activities
    .filter((a) => a.action === "MILESTONE_DISPUTED" && a.metadata?.milestoneId === m.id)
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))[0];

  return {
    open: m.status === "DISPUTED",
    resolved: !!m.disputeResolution,
    reason: m.disputeReason ?? null,
    raisedByName: event ? userDisplayName(event.user) : null,
    raisedById: event?.userId ?? event?.metadata?.disputedBy ?? null,
    raisedAt: event?.createdAt ?? null,
    resolution: m.disputeResolution ?? null,
  };
}

/** Milestones the panel should show: under review, disputed, or previously ruled on. */
export const needsAttention = (m: EscrowMilestoneView) =>
  isUnderReview(m) || m.status === "DISPUTED" || !!m.disputeResolution;

export function reviewTimeLeft(m: EscrowMilestoneView, now = Date.now()): string | null {
  if (m.status !== "AWAITING_REVIEW" || !m.reviewDeadline) return null;
  const ms = +new Date(m.reviewDeadline) - now;
  if (ms <= 0) return "Auto-release is due";
  const hours = Math.floor(ms / 3_600_000);
  if (hours < 24) return `Auto-releases in ${Math.max(hours, 1)}h`;
  const days = Math.floor(hours / 24);
  return `Auto-releases in ${days} day${days === 1 ? "" : "s"}`;
}

/** Backend: assigned collaborator, escrow LOCKED, milestone not already under review / paid. */
export const SUBMITTABLE_STATUSES = ["PENDING", "IN_PROGRESS"] as const;

export const canSubmitEvidence = (
  m: EscrowMilestoneView,
  userId: string | undefined | null,
  escrowStatus?: string | null
) =>
  escrowStatus === "LOCKED" &&
  (SUBMITTABLE_STATUSES as readonly string[]).includes(m.status) &&
  isAssignedTo(m, userId);

/** Accepts only http(s) URLs. Adds https:// when the scheme is missing. */
export function normalizeUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const u = new URL(candidate);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (!u.hostname.includes(".")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

export const hasEvidence = (e?: MilestoneEvidence | Partial<MilestoneEvidence> | null) =>
  !!e && ((e.links?.length ?? 0) + (e.files?.length ?? 0) + (e.documents?.length ?? 0) > 0 || !!e.comment?.trim());

/** Only http(s) URLs may become clickable (evidence is user-supplied). */
export const safeHref = (u: string) => normalizeUrl(u);

/**
 * Workspace files are stored in evidence.files as "workspace-file:<fileId>". Signed URLs expire after an
 * hour, so we keep the stable id and resolve it to a fresh link against the project's files when viewing.
 */
export const WORKSPACE_FILE_PREFIX = "workspace-file:";
export const toWorkspaceRef = (fileId: string) => `${WORKSPACE_FILE_PREFIX}${fileId}`;
export const parseWorkspaceRef = (value: string): string | null =>
  value.startsWith(WORKSPACE_FILE_PREFIX) ? value.slice(WORKSPACE_FILE_PREFIX.length) || null : null;
