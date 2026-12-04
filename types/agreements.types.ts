export type AgreementStatus = "DRAFT" | "PENDING_SIGNATURE" | "SIGNED" | "EXPIRED" | "CANCELLED";

export interface LegalAgreement {
  id: string;
  projectId: string;
  title: string | null;
  content: string | null;
  fileUrl: string | null;
  filePath: string | null;
  status: AgreementStatus;
  auditMetadata?: any;
  createdAt: string;
  updatedAt: string;
  expiresAt?: string | null;
  signatures?: AgreementSignature[];
  cancellation?: AgreementCancellationSummary | null; 
  cancellationRequestedById?: string | null;
  cancellationRequestedAt?: string | null;
  cancellationReason?: string | null;
  /** User IDs of parties who have consented to the pending cancellation. */
  cancellationApprovals?: string[];
  cancelledAt?: string | null;
  /** Only on GET /user/agreements */
  awaitingMySignature?: boolean;
}

export interface AgreementSignature {
  id: string;
  agreementId: string;
  userId: string;
  legalName: string;
  royaltyShare?: number | string | null;
  signedAt: string;
  user?: { id: string; email: string };
}

export interface AgreementCancellationSummary {
  requestedById: string | null;
  requestedAt: string | null;
  reason: string | null;
  approvals: string[];
  pendingFrom: string[];
  cancelledAt: string | null;
}

export interface CancellationState {
  pending: boolean;
  requestedById: string | null;
  requestedAt: string | null;
  reason: string | null;
  /** Parties (owner + signers) who have consented so far. */
  approvals: string[];
  parties: string[];
  /** Parties who still have to consent. */
  pendingFrom: string[];
}