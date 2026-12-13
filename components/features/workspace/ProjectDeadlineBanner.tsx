"use client";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { FiAlertTriangle, FiCalendar, FiCheckCircle, FiClock, FiX } from "react-icons/fi";
import Button from "@/components/ui/Button";
import DatePicker from "@/components/ui/DatePicker";
import ConfirmationModal from "@/components/ui/ConfirmationModal";
import { useProjects } from "@/hooks/projects/useProjects";
import { useCompleteProject } from "@/hooks/projects/useCompleteProject";
import { useEscrow } from "@/hooks/escrow/useEscrow";
import { getDeadlineInfo } from "@/lib/deadline";
import { getFriendlyMessage } from "@/lib/error-messages";

interface Props {
  project?: any | null;
  isOwner: boolean;
}

const fmt = (d: Date | string) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dayKey = () => new Date().toISOString().slice(0, 10);

/**
 * What happens as a project deadline approaches:
 *  - within 7 days: a yellow heads-up for everyone (dismissible for the day)
 *  - due today / overdue: a red banner. The owner can EXTEND the deadline or MARK THE PROJECT COMPLETE;
 *    collaborators are told to speak to the owner.
 *  - completed: a quiet confirmation, no prompts.
 * Nothing is enforced automatically: a missed deadline never moves money or locks the workspace.
 */
export default function ProjectDeadlineBanner({ project, isOwner }: Props) {
  const projectId: string = project?.id || "";
  const completed = project?.status === "COMPLETED";
  const info = useMemo(() => getDeadlineInfo(project?.endDate), [project?.endDate]);

  const { useUpdateProject } = useProjects();
  const updateMutation = useUpdateProject(projectId);
  const completeMutation = useCompleteProject();
  const { useProjectEscrow } = useEscrow();
  const { data: escrow } = useProjectEscrow(projectId);

  const [dismissed, setDismissed] = useState(false);
  const [extendOpen, setExtendOpen] = useState(false);
  const [newDate, setNewDate] = useState<Date | null>(null);
  const [confirmComplete, setConfirmComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const storageKey = `deadline-dismissed:${projectId}:${info.state}:${dayKey()}`;
  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(storageKey) === "1");
    } catch {
      setDismissed(false);
    }
  }, [storageKey]);

  // Money still sitting in escrow blocks completion (backend rule)
  const milestones: any[] = Array.isArray(escrow?.milestones) ? escrow.milestones : [];
  const unreleased = milestones.filter((m) => m.status !== "PAYMENT_RELEASED").length;
  const escrowHolding = ["FUNDED", "LOCKED"].includes(escrow?.status) && unreleased > 0;
  const completeBlockedReason = escrowHolding
    ? `${unreleased} milestone${unreleased === 1 ? " still has" : "s still have"} money in escrow. Release or resolve ${unreleased === 1 ? "it" : "them"} first.`
    : null;

  if (!project) return null;

  if (completed) {
    return (
      <div className="w-full mb-4 bg-primary-green/10 border border-primary-green/20 rounded-[20px] px-4 py-3 flex items-center gap-3">
        <FiCheckCircle className="text-primary-green shrink-0" size={18} />
        <span className="font-raleway font-medium text-[13px] text-white/80">
          This project was marked complete{project.completedAt ? ` on ${fmt(project.completedAt)}` : ""}. Files stay available; new tasks and applications are closed.
        </span>
      </div>
    );
  }

  if ((info.state !== "soon" && info.state !== "overdue") || dismissed) return null;
  const overdue = info.state === "overdue" || info.daysLeft === 0;

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(storageKey, "1");
    } catch {}
  };

  const openExtend = () => {
    setError(null);
    const base = startOfDay(new Date(Math.max(Date.now(), new Date(project.endDate).getTime())));
    setNewDate(addDays(base, 7));
    setExtendOpen(true);
  };

  const saveExtend = async () => {
    if (!newDate) return;
    if (startOfDay(newDate) < startOfDay(new Date())) {
      setError("Pick a date that hasn't passed.");
      return;
    }
    setError(null);
    try {
      // end of that day, so "due today" doesn't flip to overdue early
      const end = new Date(newDate.getFullYear(), newDate.getMonth(), newDate.getDate(), 23, 59, 0);
      await updateMutation.mutateAsync({ endDate: end.toISOString() });
      setExtendOpen(false);
    } catch (e) {
      setError(getFriendlyMessage(e, "projects.update"));
    }
  };

  const doComplete = async () => {
    setError(null);
    try {
      await completeMutation.mutateAsync(projectId);
      setConfirmComplete(false);
    } catch (e) {
      setConfirmComplete(false);
      setError(getFriendlyMessage(e, "projects.complete"));
    }
  };

  const tone = overdue
    ? { box: "bg-accent-pink/10 border-accent-pink/25", icon: "text-accent-pink", Icon: FiAlertTriangle }
    : { box: "bg-accent-yellow/10 border-accent-yellow/25", icon: "text-accent-yellow", Icon: FiClock };

  const headline =
    info.state === "overdue"
      ? `This project is past its deadline (${fmt(project.endDate)}).`
      : info.daysLeft === 0
        ? "This project is due today."
        : `This project is due in ${info.daysLeft} day${info.daysLeft === 1 ? "" : "s"} (${fmt(project.endDate)}).`;

  const quick = [7, 14, 30];
  const base = startOfDay(new Date(Math.max(Date.now(), new Date(project.endDate).getTime())));

  return (
    <>
      <div className={`w-full mb-4 border rounded-[20px] px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 ${tone.box}`}>
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <tone.Icon className={`${tone.icon} shrink-0 mt-0.5`} size={18} />
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="font-raleway font-semibold text-[13px] text-white">{headline}</span>
            <span className="font-raleway text-[12px] text-white/70">
              {isOwner
                ? overdue
                  ? "Extend the deadline if there's more work to do, or mark the project complete if it's finished."
                  : "You can extend the deadline now if more time is needed."
                : "Check with the project owner about the timeline."}
            </span>
            {isOwner && overdue && completeBlockedReason && (
              <span className="font-raleway text-[12px] text-white/60">Can&apos;t complete yet: {completeBlockedReason}</span>
            )}
            {error && !extendOpen && <span className="font-raleway text-[12px] text-red-300">{error}</span>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          {isOwner && (
            <Button variant="ghost" onClick={openExtend} className="border border-white/15 hover:bg-white/10 rounded-full px-4 h-9 text-[12px]" icon={FiCalendar} iconPosition="left">
              Extend deadline
            </Button>
          )}
          {isOwner && overdue && (
            <Button
              variant="primary"
              onClick={() => setConfirmComplete(true)}
              disabled={!!completeBlockedReason || completeMutation.isPending}
              className="rounded-full px-4 h-9 text-[12px] disabled:opacity-50"
              icon={FiCheckCircle}
              iconPosition="left"
            >
              Mark complete
            </Button>
          )}
          <button onClick={dismiss} aria-label="Dismiss for today" className="w-8 h-8 rounded-full flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10">
            <FiX size={16} />
          </button>
        </div>
      </div>

      {extendOpen && typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-[3px]"
            onClick={() => !updateMutation.isPending && setExtendOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="extend-title"
          >
            <div className="w-full max-w-md bg-black/80 border border-white/10 rounded-[24px] p-6 flex flex-col gap-4 backdrop-blur-xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-3">
                <h3 id="extend-title" className="font-raleway font-bold text-[16px] text-white">Extend deadline</h3>
                <button onClick={() => setExtendOpen(false)} aria-label="Close" className="text-white/50 hover:text-white">
                  <FiX size={18} />
                </button>
              </div>
              <p className="font-raleway text-[13px] leading-5 text-text-muted">
                Current deadline: <span className="text-white font-semibold">{fmt(project.endDate)}</span>. Collaborators will see the new date.
              </p>
              <div className="flex flex-wrap gap-2">
                {quick.map((n) => (
                  <button
                    key={n}
                    onClick={() => setNewDate(addDays(base, n))}
                    className="px-3 py-1.5 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 font-raleway font-semibold text-[12px] text-white/80"
                  >
                    +{n} days
                  </button>
                ))}
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-raleway font-semibold text-[13px] text-white/70">New deadline</label>
                <DatePicker
                  selectedDate={newDate}
                  onSelect={setNewDate}
                  minDate={startOfDay(new Date())}
                  className="bg-white/10 text-white border-2 border-transparent hover:border-primary-green rounded-full px-4 font-medium"
                />
              </div>
              {error && <span className="font-raleway text-[12px] text-red-300">{error}</span>}
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-1">
                <Button variant="ghost" onClick={() => setExtendOpen(false)} disabled={updateMutation.isPending} className="rounded-full border border-white/10 hover:bg-white/5 px-6">
                  Cancel
                </Button>
                <Button variant="primary" onClick={saveExtend} disabled={!newDate || updateMutation.isPending} className="rounded-full px-6 shadow-btn-primary disabled:opacity-50">
                  {updateMutation.isPending ? "Saving..." : "Save deadline"}
                </Button>
              </div>
            </div>
          </div>,
          document.body
        )}

      <ConfirmationModal
        isOpen={confirmComplete}
        onClose={() => setConfirmComplete(false)}
        onConfirm={doComplete}
        isLoading={completeMutation.isPending}
        title="Mark project as complete?"
        confirmText="Mark complete"
        description="Collaborators are notified, new tasks and applications are closed, and files stay readable. This can't be undone."
      />
    </>
  );
}
