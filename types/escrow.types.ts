export interface Escrow {
  id: string;
  projectId: string;
  agreementId: string;
  totalAmount: number;
  fundedAmount: number;
  releasedAmount: number;
  status: "PENDING_FUNDING" | "FUNDED" | "LOCKED" | "COMPLETED";
  fundingDeadline?: string;
  reviewPeriodDays: number;
  createdAt: string;
}

export interface EscrowMilestone {
  id: string;
  title: string;
  amount: number;
  status: "PENDING" | "IN_PROGRESS" | "SUBMITTED" | "AWAITING_REVIEW" | "APPROVED" | "PAYMENT_RELEASED" | "DISPUTED";
  dueDate: string | null;
  submittedAt: string | null;
  reviewDeadline: string | null;
  evidence: {
    files?: string[];
    links?: string[];
    documents?: string[];
    comment?: string;
  } | null;
  isAutoReleased: boolean;
  collaborators: {
    userId: string;
    paymentReference: string | null;
    releasedAt: string | null;
  }[];
}

export interface EscrowAllocation {
  id: string;
  userId: string;
  totalAmount: number;
  releasedAmount: number;
  approvalStatus: "PENDING" | "APPROVED" | "CHANGES_REQUESTED" | "REJECTED";
}

export interface ConfigureEscrowPayload {
  totalAmount: number;
  agreementId: string;
  reviewPeriodDays?: number;
  fundingDeadline?: string;
  fundingMethod?: string;
  milestones: {
    title: string;
    amount: number;
    collaboratorIds: string[];
  }[];
}

export interface SubmitMilestonePayload {
  evidence: {
    files?: string[];
    links?: string[];
    documents?: string[];
    comment?: string;
  };
}

export interface EscrowActivity {
  id: string;
  escrowId: string;
  userId?: string | null;
  action: string;
  details?: string | null;
  metadata?: Record<string, any> | null;
  createdAt: string;
  user?: { id: string; email?: string; firstName?: string | null; lastName?: string | null; displayName?: string | null } | null;
}

export type EscrowWithDetails = Escrow & {
  milestones: EscrowMilestone[];
  allocations: EscrowAllocation[];
  activities: EscrowActivity[];
};

