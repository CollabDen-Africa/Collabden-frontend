export type MilestoneStatus =
  | "PENDING"
  | "IN_PROGRESS"
  | "SUBMITTED"
  | "AWAITING_REVIEW"
  | "APPROVED"
  | "PAYMENT_RELEASED"
  | "DISPUTED";

export interface MilestoneUserRef {
  id: string;
  email?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  displayName?: string | null;
}

export interface MilestoneCollaboratorLink {
  id?: string;
  userId: string;
  user?: MilestoneUserRef | null;
  paymentReference?: string | null;
  releasedAt?: string | null;
}

/** Shape returned inside GET /projects/:id/escrow -> milestones[] */
export interface EscrowMilestoneView {
  id: string;
  title: string;
  description?: string | null;
  amount: number | string;
  status: MilestoneStatus;
  dueDate?: string | null;
  submittedAt?: string | null;
  reviewDeadline?: string | null;
  approvedAt?: string | null;
  evidence?: { files?: string[]; links?: string[]; documents?: string[]; comment?: string } | null;
  disputeReason?: string | null;
  disputeResolution?: string | null;
  isAutoReleased?: boolean;
  collaborators?: MilestoneCollaboratorLink[];
}

/** Shape returned inside GET /projects/:id/escrow -> activities[] (latest 50) */
export interface EscrowActivityView {
  id: string;
  action: string;
  details?: string | null;
  metadata?: Record<string, any> | null;
  userId?: string | null;
  user?: MilestoneUserRef | null;
  createdAt: string;
}

export interface DisputeInfo {
  /** Milestone is currently frozen awaiting admin resolution */
  open: boolean;
  /** An admin has already ruled on this milestone at some point */
  resolved: boolean;
  reason: string | null;
  raisedByName: string | null;
  raisedById: string | null;
  raisedAt: string | null;
  resolution: string | null;
}

/** Body of POST .../milestones/:id/submit (matches submitMilestoneSchema) */
export interface MilestoneEvidence {
  files: string[];
  links: string[];
  documents: string[];
  comment: string;
}
export interface SubmitEvidencePayload {
  evidence: MilestoneEvidence;
}

/** A file from the project's Files tab, as returned in project detail (url is a short-lived signed URL). */
export interface WorkspaceFileRef {
  id: string;
  name: string;
  url?: string | null;
  size?: number | null;
  type?: string | null;
}
