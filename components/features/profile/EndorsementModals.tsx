"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FiX, FiCheckCircle, FiStar, FiShield } from "react-icons/fi";
import { getFriendlyMessage } from "@/lib/error-messages";
import { useProfile } from "@/hooks/profile/useProfile";
import { isSkillEndorsement, type Endorsement } from "./TestimonialsSection";

import type { SharedProject } from "@/services/profile.service";
export type { SharedProject };

export const isCompletedProject = (p?: { status?: string } | null) => /^complete/i.test(p?.status || "");

/* ------------------------------- shared shell ------------------------------ */

function ModalShell({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-90 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-white/10 bg-card-glass-bg p-6 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-raleway font-bold text-[18px] text-white">{title}</h2>
            {subtitle && <p className="font-raleway text-[13px] text-white/50 mt-1">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-white/60 hover:bg-white/10 hover:text-white"><FiX size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function SuccessPanel({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-6 text-center">
      <FiCheckCircle className="text-primary-green" size={36} />
      <p className="font-raleway font-semibold text-[15px] text-white">{message}</p>
      <button type="button" onClick={onClose} className="h-11 px-8 rounded-full bg-primary-green text-[13px] font-bold text-white hover:brightness-110">Done</button>
    </div>
  );
}

/** Shown when the backend says you two haven't completed work together: the verification prompt. */
function NotVerified({ name, action }: { name: string; action: string }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
      <FiShield className="text-white/50 shrink-0 mt-0.5" size={18} />
      <p className="font-raleway text-[13px] text-white/70 leading-5">
        You can only {action} someone you&apos;ve worked with. Once you and {name} have collaborated on a project together, you&apos;ll be able to do it here.
      </p>
    </div>
  );
}

function ProjectPicker({ projects, value, onChange, label }: { projects: SharedProject[]; value: string; onChange: (id: string) => void; label: string }) {
  if (projects.length === 1) {
    return (
      <div className="flex flex-col gap-1.5">
        <span className="font-raleway text-[12px] text-white/50">{label}</span>
        <div className="flex items-center gap-2 h-11 rounded-full bg-white/5 border border-white/10 px-4 text-[14px] text-white">
          <FiShield className="text-primary-green shrink-0" size={14} /> <span className="truncate">{projects[0].name}</span>
        </div>
      </div>
    );
  }
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-raleway text-[12px] text-white/50">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-11 rounded-full bg-white/5 border border-white/10 px-4 text-[14px] text-white outline-none focus:border-primary-green">
        <option value="" className="bg-card-glass-dark">Select a project…</option>
        {projects.map((p) => <option key={p.id} value={p.id} className="bg-card-glass-dark">{p.name}</option>)}
      </select>
    </label>
  );
}

/* ----------------------------- skill endorsement ---------------------------- */

export interface EndorseInput { skill: string; projectId: string; content: string }

export function EndorseSkillModal({
  isOpen, onClose, targetName, targetId, skills, projects, onSubmit, loading = false, loadFailed = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  targetName: string;
  /** Used to load the person's profile skills when `skills` isn't supplied */
  targetId?: string;
  /**
   * Skills listed on the person's profile. The backend only accepts one of these, so there is no
   * free-text option. Leave undefined (and pass `targetId`) to have the modal load them.
   */
  skills?: string[];
  /** Projects you both worked on: this is what proves you can endorse them */
  projects: SharedProject[];
  onSubmit: (input: EndorseInput) => Promise<unknown>;
  /** The shared-project lookup is still running */
  loading?: boolean;
  /** The lookup failed (don't tell the user they haven't worked together: we don't know) */
  loadFailed?: boolean;
}) {
  const [skill, setSkill] = useState("");
  const [projectId, setProjectId] = useState("");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // The backend validates the skill against the recipient's profile, so we offer exactly those.
  const { useUserProfile } = useProfile();
  const needsLookup = skills === undefined && Boolean(targetId);
  const { data: recipient, isLoading: skillsLoading, isError: skillsFailed } = useUserProfile(isOpen && needsLookup ? targetId! : "");
  const profileSkills: string[] | undefined = skills ?? (Array.isArray(recipient?.skills) ? recipient.skills : undefined);

  useEffect(() => {
    if (!isOpen) return;
    setSkill(""); setContent(""); setError(null); setBusy(false); setDone(false);
    setProjectId(projects.length === 1 ? projects[0].id : "");
  }, [isOpen, projects]);

  const uniqueSkills = useMemo(
    () => Array.from(new Set((profileSkills || []).filter((s): s is string => typeof s === "string").map((s) => s.trim()).filter(Boolean))),
    [profileSkills]
  );
  const canSubmit = Boolean(skill && projectId) && !busy;
  const lookingUp = loading || (needsLookup && skillsLoading);
  const lookupFailed = loadFailed || (needsLookup && skillsFailed);

  if (!isOpen) return null;

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true); setError(null);
    try {
      await onSubmit({ skill, projectId, content: content.trim() });
      setDone(true);
    } catch (e) {
      setError(getFriendlyMessage(e, "profile.endorse"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell title={`Endorse ${targetName}`} subtitle="Vouch for a skill you've seen them use." onClose={onClose}>
      {done ? (
        <SuccessPanel message={`Your endorsement for ${targetName} has been sent.`} onClose={onClose} />
      ) : lookingUp ? (
        <div className="flex items-center justify-center gap-3 py-8 text-white/60 text-[13px]">
          <div className="w-5 h-5 rounded-full border-2 border-white/20 border-t-primary-green animate-spin" />
          Checking the projects you share…
        </div>
      ) : lookupFailed ? (
        <p role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-[13px] text-red-200">
          We couldn&apos;t check the projects you share with {targetName} right now. Please try again in a moment.
        </p>
      ) : projects.length === 0 ? (
        <NotVerified name={targetName} action="endorse" />
      ) : uniqueSkills.length === 0 ? (
        <p className="rounded-2xl border border-white/10 bg-white/5 p-4 font-raleway text-[13px] text-white/70 leading-5">
          {targetName} hasn&apos;t listed any skills on their profile yet, so there&apos;s nothing to endorse. You can write a testimonial instead once a project you shared is completed.
        </p>
      ) : (
        <>
          <ProjectPicker projects={projects} value={projectId} onChange={setProjectId} label="Project you worked on together" />

          <div className="flex flex-col gap-2">
            <span className="font-raleway text-[12px] text-white/50">Skill (from their profile)</span>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Skill">
              {uniqueSkills.map((s) => (
                <button key={s} type="button" role="radio" aria-checked={skill === s} onClick={() => setSkill(s)}
                  className={`rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors ${skill === s ? "border-primary-green bg-primary-green/20 text-primary-green" : "border-white/10 bg-popover text-white/70 hover:bg-white/10"}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-raleway text-[12px] text-white/50">Add a note (optional)</span>
            <textarea value={content} maxLength={600} onChange={(e) => setContent(e.target.value)} rows={3}
              placeholder="What did you see them do well?"
              className="rounded-2xl bg-card-glass-dark border border-white/10 p-4 text-[13px] text-white placeholder:text-white/30 outline-none focus:border-primary-green resize-none" />
          </label>

          {error && <p role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-[13px] text-red-200">{error}</p>}

          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="h-11 px-6 rounded-full border border-white/10 text-[13px] font-bold text-white/70 hover:bg-white/5">Cancel</button>
            <button type="button" onClick={submit} disabled={!canSubmit} className="h-11 px-6 rounded-full bg-primary-green text-[13px] font-bold text-white hover:brightness-110 disabled:opacity-50">
              {busy ? "Sending…" : "Endorse"}
            </button>
          </div>
        </>
      )}
    </ModalShell>
  );
}

/* -------------------------------- testimonial ------------------------------- */

export interface TestimonialInput { projectId: string; rating?: number; content: string }
const MIN_LEN = 20;
const MAX_LEN = 600;

export function TestimonialModal({
  isOpen, onClose, targetName, projects, onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  targetName: string;
  /** Shared projects that are COMPLETED and don't have a testimonial from you yet */
  projects: SharedProject[];
  onSubmit: (input: TestimonialInput) => Promise<unknown>;
}) {
  const [projectId, setProjectId] = useState("");
  const [rating, setRating] = useState(0);
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setRating(0); setContent(""); setError(null); setBusy(false); setDone(false);
    setProjectId(projects.length === 1 ? projects[0].id : "");
  }, [isOpen, projects]);

  if (!isOpen) return null;
  const length = content.trim().length;
  const canSubmit = Boolean(projectId) && length >= MIN_LEN && length <= MAX_LEN && !busy;

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true); setError(null);
    try {
      await onSubmit({ projectId, ...(rating >= 1 ? { rating } : {}), content: content.trim() });
      setDone(true);
    } catch (e) {
      setError(getFriendlyMessage(e, "profile.testimonial"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell title={`Write a testimonial for ${targetName}`} subtitle="Share what it was like to work with them on a finished project." onClose={onClose}>
      {done ? (
        <SuccessPanel message={`Your testimonial for ${targetName} has been posted.`} onClose={onClose} />
      ) : projects.length === 0 ? (
        <p className="rounded-2xl border border-white/10 bg-white/5 p-4 font-raleway text-[13px] text-white/70 leading-5">
          Testimonials open once a project you worked on with {targetName} is marked completed. If you&apos;ve already written one for every shared project, there&apos;s nothing more to add.
        </p>
      ) : (
        <>
          <ProjectPicker projects={projects} value={projectId} onChange={setProjectId} label="Completed project" />

          <div className="flex flex-col gap-1.5">
            <span className="font-raleway text-[12px] text-white/50">Rating (optional)</span>
            <div className="flex gap-1" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(rating === n ? 0 : n)} className="p-1">
                  <FiStar size={24} className={n <= rating ? "text-primary-green fill-primary-green" : "text-white/30"} />
                </button>
              ))}
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-raleway text-[12px] text-white/50">Your testimonial</span>
            <textarea value={content} maxLength={MAX_LEN} onChange={(e) => setContent(e.target.value)} rows={5}
              placeholder={`What was it like working with ${targetName}?`}
              className="rounded-2xl bg-white/5 border border-white/10 p-4 text-[13px] text-white placeholder:text-white/30 outline-none focus:border-primary-green resize-none" />
            <span className={`text-[11px] ${length > 0 && length < MIN_LEN ? "text-red-300" : "text-white/40"}`}>
              {length < MIN_LEN ? `At least ${MIN_LEN} characters (${length}/${MIN_LEN})` : `${length}/${MAX_LEN}`}
            </span>
          </label>

          {error && <p role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-[13px] text-red-200">{error}</p>}

          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="h-11 px-6 rounded-full border border-white/10 text-[13px] font-bold text-white/70 hover:bg-white/5">Cancel</button>
            <button type="button" onClick={submit} disabled={!canSubmit} className="h-11 px-6 rounded-full bg-primary-green text-[13px] font-bold text-white hover:brightness-110 disabled:opacity-50">
              {busy ? "Posting…" : "Post testimonial"}
            </button>
          </div>
        </>
      )}
    </ModalShell>
  );
}


/* ------------------------- edit your own endorsement ------------------------- */

export interface EditEndorsementInput { content?: string | null; rating?: number | null }

/**
 * The endorser changes what they wrote. Skill and project can't change (the backend refuses it),
 * so only the text and, for testimonials, the optional rating are editable.
 */
export function EditEndorsementModal({
  endorsement, targetName, onClose, onSubmit,
}: {
  endorsement: Endorsement | null;
  targetName: string;
  onClose: () => void;
  onSubmit: (id: string, input: EditEndorsementInput) => Promise<unknown>;
}) {
  const isSkill = endorsement ? isSkillEndorsement(endorsement) : false;
  const [content, setContent] = useState("");
  const [rating, setRating] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!endorsement) return;
    setContent(endorsement.content || "");
    setRating(endorsement.rating ? Math.round(endorsement.rating) : 0);
    setError(null); setBusy(false); setDone(false);
  }, [endorsement]);

  if (!endorsement) return null;
  const length = content.trim().length;
  const changed = content.trim() !== (endorsement.content || "").trim() || (!isSkill && rating !== (endorsement.rating ? Math.round(endorsement.rating) : 0));
  const valid = isSkill ? length <= MAX_LEN : length >= MIN_LEN && length <= MAX_LEN;
  const canSubmit = valid && changed && !busy;

  const submit = async () => {
    if (!canSubmit || !endorsement.id) return;
    setBusy(true); setError(null);
    try {
      await onSubmit(
        endorsement.id,
        isSkill ? { content: content.trim() || null } : { content: content.trim(), rating: rating >= 1 ? rating : null }
      );
      setDone(true);
    } catch (e) {
      setError(getFriendlyMessage(e, "profile.endorsementManage"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      title={isSkill ? `Edit your note on ${endorsement.skill}` : `Edit your testimonial for ${targetName}`}
      subtitle={isSkill ? "The skill and project stay the same." : "The project stays the same."}
      onClose={onClose}
    >
      {done ? (
        <SuccessPanel message="Your changes have been saved." onClose={onClose} />
      ) : (
        <>
          {!isSkill && (
            <div className="flex flex-col gap-1.5">
              <span className="font-raleway text-[12px] text-white/50">Rating (optional)</span>
              <div className="flex gap-1" role="radiogroup" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(rating === n ? 0 : n)} className="p-1">
                    <FiStar size={24} className={n <= rating ? "text-primary-green fill-primary-green" : "text-white/30"} />
                  </button>
                ))}
              </div>
            </div>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="font-raleway text-[12px] text-white/50">{isSkill ? "Note (optional)" : "Your testimonial"}</span>
            <textarea value={content} maxLength={MAX_LEN} onChange={(e) => setContent(e.target.value)} rows={5}
              className="rounded-2xl bg-white/5 border border-white/10 p-4 text-[13px] text-white placeholder:text-white/30 outline-none focus:border-primary-green resize-none" />
            <span className={`text-[11px] ${!isSkill && length < MIN_LEN ? "text-red-300" : "text-white/40"}`}>
              {!isSkill && length < MIN_LEN ? `At least ${MIN_LEN} characters (${length}/${MIN_LEN})` : `${length}/${MAX_LEN}`}
            </span>
          </label>

          {error && <p role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-[13px] text-red-200">{error}</p>}

          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="h-11 px-6 rounded-full border border-white/10 text-[13px] font-bold text-white/70 hover:bg-white/5">Cancel</button>
            <button type="button" onClick={submit} disabled={!canSubmit} className="h-11 px-6 rounded-full bg-primary-green text-[13px] font-bold text-white hover:brightness-110 disabled:opacity-50">
              {busy ? "Saving…" : "Save changes"}
            </button>
          </div>
        </>
      )}
    </ModalShell>
  );
}


/* ------------------- endorse someone from a list (e.g. Connections) ------------------- */

/**
 * Self-contained: looks up the projects you share with `target` (the verification step),
 * then shows the endorse form, or the "you haven't worked together" prompt.
 */
export function EndorsePersonDialog({
  target,
  onClose,
}: {
  target: { id: string; name: string; skills?: string[] } | null;
  onClose: () => void;
}) {
  const { useSharedProjects, useEndorseSkill } = useProfile();
  const { data, isLoading, isError } = useSharedProjects(target?.id || "", Boolean(target));
  const endorse = useEndorseSkill(target?.id || "");
  const projects: SharedProject[] = Array.isArray(data) ? data : [];

  return (
    <EndorseSkillModal
      isOpen={Boolean(target)}
      onClose={onClose}
      targetName={target?.name || ""}
      targetId={target?.id}
      skills={target?.skills?.length ? target.skills : undefined}
      projects={projects}
      loading={isLoading}
      loadFailed={isError}
      onSubmit={(input) => endorse.mutateAsync(input)}
    />
  );
}
