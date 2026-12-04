export type RoyaltyApprovalStatus = "PENDING" | "ACCEPTED" | "REJECTED";

export interface RoyaltySplit {
  id?: string;
  projectId?: string;
  userId: string;
  royaltyShare: number | string;
  role?: string | null;
  approvalStatus: RoyaltyApprovalStatus;
  approvalComment?: string | null;
  respondedAt?: string | null;
  user?: {
    id: string;
    email?: string;
    displayName?: string | null;
    legalName?: string | null;
    avatarUrl?: string | null;
  };
  createdAt: string;
  updatedAt: string;
}

export interface RoyaltySettingsResponse {
  projectId: string;
  totalShare: number;
  remainingShare: number;
  hasRoyalties: boolean;
  allAccepted: boolean;
  pendingAcceptanceFrom: string[];
  splits: RoyaltySplit[];
}

export interface UpdateRoyaltySplitInput {
  userId: string;
  royaltyShare: number;
  role?: string | null;
}

/** Why someone can't sign yet. null = they can. */
export type RoyaltyBlocker = "unassigned" | "pending" | "rejected";