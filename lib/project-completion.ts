/**
 * Rules for when an owner may mark a project completed. The backend must enforce the same rules; this only
 * decides what the UI shows and which reasons to display when the button is disabled.
 *
 *  - Only the owner can complete a project.
 *  - Already completed -> nothing to do.
 *  - If an escrow exists: every milestone must be PAYMENT_RELEASED and none DISPUTED.
 *  - No escrow (unpaid collaboration): allowed, the owner confirms in a dialog.
 */
export const PROJECT_COMPLETED_STATUSES = ["COMPLETED", "ARCHIVED_COMPLETED"] as const;

export const isProjectCompleted = (project: any): boolean =>
  PROJECT_COMPLETED_STATUSES.includes(String(project?.status ?? "").toUpperCase() as any) ||
  Boolean(project?.completedAt);

export interface CompletionCheck {
  canComplete: boolean;
  /** Plain-language reasons the button is disabled (empty when canComplete) */
  blockers: string[];
  /** True when there is no escrow, so the dialog should say "no payments are tied to this project" */
  hasNoEscrow: boolean;
}

export const getCompletionCheck = (project: any, escrow: any, isOwner: boolean): CompletionCheck => {
  if (!isOwner) return { canComplete: false, blockers: ["Only the project owner can complete a project."], hasNoEscrow: false };
  if (isProjectCompleted(project)) return { canComplete: false, blockers: ["This project is already completed."], hasNoEscrow: false };

  const milestones: any[] = Array.isArray(escrow?.milestones) ? escrow.milestones : [];
  if (!escrow || milestones.length === 0) return { canComplete: true, blockers: [], hasNoEscrow: true };

  const blockers: string[] = [];
  const disputed = milestones.filter((m) => m.status === "DISPUTED").length;
  const unpaid = milestones.filter((m) => m.status !== "PAYMENT_RELEASED" && m.status !== "DISPUTED").length;
  if (disputed) blockers.push(`${disputed} milestone${disputed > 1 ? "s are" : " is"} in dispute.`);
  if (unpaid) blockers.push(`${unpaid} milestone${unpaid > 1 ? "s still need" : " still needs"} to be approved and paid.`);
  return { canComplete: blockers.length === 0, blockers, hasNoEscrow: false };
};
