/**
 * Agreement rules the UI needs.
 *
 * The list endpoint returns the raw cancellation fields (cancellationRequestedById,
 * cancellationApprovals, ...). The derived `cancellation` summary only comes back from the
 * cancel / respond calls, so we always derive it here from the raw fields.
 */

import type { CancellationState } from "@/types/agreements.types";

type CollaboratorLike = {
  userId?: string;
  role?: string;
  isActive?: boolean;
  inviteStatus?: string;
  user?: { id?: string };
};

/** Everyone who has to sign: the owner plus active collaborators who accepted their invite. */
export const getRequiredSignerIds = (
  ownerId: string | undefined,
  collaborators: CollaboratorLike[] = [],
): string[] => {
  const ids = new Set<string>();
  if (ownerId) ids.add(ownerId);
  for (const c of collaborators) {
    const id = c.userId || c.user?.id;
    if (!id) continue;
    if (c.role === "OWNER" || (c.isActive && (c.inviteStatus ?? "ACCEPTED") === "ACCEPTED")) ids.add(id);
  }
  return [...ids];
};

export const getCancellationState = (agreement: any, ownerId?: string): CancellationState => {
  const signerIds: string[] = (agreement?.signatures || []).map((s: any) => s.userId).filter(Boolean);
  const parties = [...new Set([...(ownerId ? [ownerId] : []), ...signerIds])];
  const approvals: string[] = Array.isArray(agreement?.cancellationApprovals) ? agreement.cancellationApprovals : [];
  const requestedById: string | null = agreement?.cancellationRequestedById ?? null;
  const pending = Boolean(requestedById) && agreement?.status !== "CANCELLED";
  return {
    pending,
    requestedById,
    requestedAt: agreement?.cancellationRequestedAt ?? null,
    reason: agreement?.cancellationReason ?? null,
    approvals,
    parties,
    pendingFrom: pending ? parties.filter((id) => !approvals.includes(id)) : [],
  };
};
