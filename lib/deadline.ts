/**
 * Deadline status shared by the marketplace cards, the featured carousel and the workspace.
 *  - "overdue": the date has passed
 *  - "soon":    due within SOON_DAYS (today included)
 *  - "ok" / "none"
 */
export const SOON_DAYS = 7;

export type DeadlineState = "overdue" | "soon" | "ok" | "none";

export interface DeadlineInfo {
  state: DeadlineState;
  daysLeft: number | null; // negative when overdue
  label: string | null;
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export function getDeadlineInfo(raw?: string | Date | null): DeadlineInfo {
  if (!raw) return { state: "none", daysLeft: null, label: null };
  const date = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(date.getTime())) return { state: "none", daysLeft: null, label: null };

  const days = Math.round((startOfDay(date).getTime() - startOfDay(new Date()).getTime()) / 86_400_000);

  if (days < 0) {
    const n = Math.abs(days);
    return { state: "overdue", daysLeft: days, label: n === 1 ? "Overdue by 1 day" : `Overdue by ${n} days` };
  }
  if (days === 0) return { state: "soon", daysLeft: 0, label: "Due today" };
  if (days <= SOON_DAYS) return { state: "soon", daysLeft: days, label: days === 1 ? "Due tomorrow" : `Due in ${days} days` };
  return { state: "ok", daysLeft: days, label: null };
}

/**
 * For a marketplace project object. Uses the raw date when the listing carries one
 * (deadlineAt / endDate), otherwise falls back to the listing's own `isUrgent` flag.
 */
export function projectDeadlineInfo(project: any): DeadlineInfo {
  const raw = project?.deadlineAt ?? project?.endDate ?? project?.rawDeadline;
  const info = getDeadlineInfo(raw);
  if (info.state !== "none") return info;
  if (project?.isUrgent) return { state: "soon", daysLeft: null, label: "Deadline soon" };
  return info;
}
