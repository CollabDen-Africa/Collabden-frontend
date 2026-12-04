"use client";
import { useMemo, useState } from "react";
import { FiAward, FiCheckCircle, FiShield } from "react-icons/fi";


export interface Endorsement {
  id?: string;
  type?: "SKILL" | "TESTIMONIAL";
  skill?: string | null;
  rating?: number | null;
  content?: string | null;
  projectId?: string | null;
  project?: { id?: string; name?: string } | null;
  endorser?: {
    id?: string;
    displayName?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    avatarUrl?: string | null;
    role?: string | null;
  };
  createdAt?: string;
}

const formatDate = (value?: string) => {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
};

export const isSkillEndorsement = (e: Endorsement) => e.type === "SKILL" || (!e.type && Boolean(e.skill));
export const projectNameOf = (e: Endorsement) => e.project?.name || "";
export const projectIdOf = (e: Endorsement) => e.projectId || e.project?.id || "";
export const authorIdOf = (e: Endorsement) => e.endorser?.id || "";
export const authorNameOf = (e: Endorsement) =>
  e.endorser?.displayName || [e.endorser?.firstName, e.endorser?.lastName].filter(Boolean).join(" ") || "Collaborator";

/**
 * "Manage" list. On your own profile: everything people wrote about you, each with Hide.
 * On someone else's: only what you wrote there, with Edit and Withdraw (confirmed first).
 */
function ManageList({
  endorsements, viewerId, isOwnProfile, busyId, onEdit, onWithdraw, onHide,
}: {
  endorsements: Endorsement[];
  viewerId?: string;
  isOwnProfile: boolean;
  busyId?: string | null;
  onEdit?: (e: Endorsement) => void;
  onWithdraw?: (e: Endorsement) => void;
  onHide?: (e: Endorsement) => void;
}) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const rows = endorsements.filter((e) => e.id && (isOwnProfile ? true : viewerId && authorIdOf(e) === viewerId));
  if (!rows.length || (isOwnProfile ? !onHide : !onEdit && !onWithdraw)) return null;

  const btn = "rounded-full border border-white/10 px-3 py-1 text-[11px] font-semibold text-white/70 hover:bg-white/10 disabled:opacity-50";
  return (
    <details className="group rounded-2xl border border-white/10 bg-black/10">
      <summary className="cursor-pointer list-none px-4 py-3 font-raleway text-[12px] font-semibold text-white/70 flex items-center justify-between">
        {isOwnProfile ? "Manage what appears on your profile" : "Your endorsements here"}
        <span className="text-white/40">{rows.length}</span>
      </summary>
      <ul className="flex flex-col divide-y divide-white/5 px-4 pb-2">
        {rows.map((e) => {
          const label = isSkillEndorsement(e) ? `Skill · ${e.skill}` : `Testimonial${projectNameOf(e) ? ` · ${projectNameOf(e)}` : ""}`;
          const busy = busyId === e.id;
          return (
            <li key={e.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="font-raleway text-[12px] font-semibold text-white">{label}{isOwnProfile && <span className="font-normal text-white/50"> · from {authorNameOf(e)}</span>}</p>
                {e.content && <p className="truncate font-raleway text-[12px] text-white/50">&quot;{e.content}&quot;</p>}
              </div>
              <div className="flex shrink-0 gap-2">
                {isOwnProfile ? (
                  <button type="button" disabled={busy} onClick={() => onHide?.(e)} className={btn}>{busy ? "Hiding…" : "Hide"}</button>
                ) : confirmId === e.id ? (
                  <>
                    <button type="button" disabled={busy} onClick={() => { onWithdraw?.(e); setConfirmId(null); }} className="rounded-full bg-red-500/80 px-3 py-1 text-[11px] font-semibold text-white hover:bg-red-500 disabled:opacity-50">Yes, withdraw</button>
                    <button type="button" onClick={() => setConfirmId(null)} className={btn}>Keep</button>
                  </>
                ) : (
                  <>
                    {onEdit && <button type="button" disabled={busy} onClick={() => onEdit(e)} className={btn}>Edit</button>}
                    {onWithdraw && <button type="button" disabled={busy} onClick={() => setConfirmId(e.id!)} className={btn}>{busy ? "Withdrawing…" : "Withdraw"}</button>}
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

export default function TestimonialsSection({
  endorsements = [],
  targetName = "this person",
  isOwnProfile = false,
  /** Viewer has at least one project in common with this person (checked by the backend) */
  canEndorse = false,
  /** Viewer has a completed shared project they haven't written a testimonial for yet */
  canWriteTestimonial = false,
  /** Whether the shared-project lookup has finished (avoids flashing the "only collaborators" hint) */
  verificationReady = true,
  onEndorse,
  onWriteTestimonial,
  viewerId,
  busyId = null,
  onEditEndorsement,
  onWithdrawEndorsement,
  onHideEndorsement,
}: {
  endorsements?: Endorsement[];
  targetName?: string;
  isOwnProfile?: boolean;
  canEndorse?: boolean;
  canWriteTestimonial?: boolean;
  verificationReady?: boolean;
  onEndorse?: () => void;
  onWriteTestimonial?: () => void;
  /** Signed-in user, to find the endorsements they wrote */
  viewerId?: string;
  /** Endorsement currently being withdrawn / hidden */
  busyId?: string | null;
  onEditEndorsement?: (e: Endorsement) => void;
  onWithdrawEndorsement?: (e: Endorsement) => void;
  onHideEndorsement?: (e: Endorsement) => void;
}) {
  const { skillGroups, testimonials, skillNotes } = useMemo(() => {
    const groups = new Map<string, { skill: string; count: number; endorsers: string[] }>();
    const tests: Endorsement[] = [];
    const notes: Endorsement[] = [];
    for (const e of endorsements) {
      if (isSkillEndorsement(e) && e.skill) {
        const key = e.skill.trim().toLowerCase();
        const g = groups.get(key) ?? { skill: e.skill.trim(), count: 0, endorsers: [] };
        g.count += 1;
        g.endorsers.push(authorNameOf(e));
        groups.set(key, g);
        if (e.content?.trim()) notes.push(e);
      } else {
        tests.push(e);
      }
    }
    return { skillGroups: Array.from(groups.values()).sort((a, b) => b.count - a.count), testimonials: tests, skillNotes: notes };
  }, [endorsements]);

  const showActions = !isOwnProfile;
  const showVerificationHint = showActions && verificationReady && !canEndorse;

  return (
    <div className="w-full bg-white/5 border border-white/10 rounded-[35px] p-6 flex flex-col gap-6 backdrop-blur-md">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="font-bold text-[18px] text-white pl-px">Endorsements &amp; Testimonials</h2>
        {showActions && (canEndorse || canWriteTestimonial) && (
          <div className="flex flex-wrap gap-2">
            {canEndorse && (
              <button type="button" onClick={onEndorse} className="flex items-center gap-1.5 h-9.5 rounded-[14px] border border-white/10 bg-white/5 px-4 text-[12px] font-semibold text-white hover:bg-white/10 transition-colors">
                <FiAward size={14} /> Endorse a skill
              </button>
            )}
            {canWriteTestimonial && (
              <button type="button" onClick={onWriteTestimonial} className="flex items-center gap-1.5 h-9.5 rounded-[14px] bg-primary-green px-4 text-[12px] font-semibold text-white hover:brightness-110 transition-all">
                Write a testimonial
              </button>
            )}
          </div>
        )}
      </div>

      {showVerificationHint && (
        <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-black/10 px-4 py-3">
          <FiShield className="text-white/40 shrink-0 mt-0.5" size={16} />
          <p className="font-raleway text-[12px] text-white/50 leading-5">
            Endorsements and testimonials can only come from people who&apos;ve worked with {targetName} on a project.
          </p>
        </div>
      )}

      {skillGroups.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="font-raleway font-semibold text-[13px] text-white/60 uppercase tracking-wider">Endorsed skills</h3>
          <div className="flex flex-wrap gap-2">
            {skillGroups.map((g) => (
              <span key={g.skill} title={`Endorsed by ${g.endorsers.join(", ")}`} className="flex items-center gap-2 rounded-full border border-primary-green/30 bg-primary-green/10 px-3.5 py-1.5 text-[12px] font-medium text-primary-green">
                {g.skill}
                <span className="rounded-full bg-primary-green/20 px-2 py-0.5 text-[10px] font-bold">{g.count}</span>
              </span>
            ))}
          </div>
          {skillNotes.length > 0 && (
            <ul className="flex flex-col gap-2">
              {skillNotes.slice(0, 3).map((n) => (
                <li key={n.id} className="font-raleway text-[12px] leading-5 text-white/60">
                  <span className="italic">&quot;{n.content}&quot;</span>
                  <span className="text-white/40"> — {authorNameOf(n)}, on {n.skill}</span>
                </li>
              ))}
              {skillNotes.length > 3 && <li className="font-raleway text-[11px] text-white/30">+{skillNotes.length - 3} more notes</li>}
            </ul>
          )}
        </div>
      )}

      <ManageList
        endorsements={endorsements}
        viewerId={viewerId}
        isOwnProfile={isOwnProfile}
        busyId={busyId}
        onEdit={onEditEndorsement}
        onWithdraw={onWithdrawEndorsement}
        onHide={onHideEndorsement}
      />

      <div className="flex flex-col gap-3 flex-1">
        {skillGroups.length > 0 && <h3 className="font-raleway font-semibold text-[13px] text-white/60 uppercase tracking-wider">Testimonials</h3>}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-8 w-full">
          {testimonials.map((test, index) => {
            const name = authorNameOf(test);
            const project = projectNameOf(test);
            const meta = [test.endorser?.role, project, formatDate(test.createdAt)].filter(Boolean).join(" · ");
            const rating = test.rating ? Math.round(test.rating) : 0;
            return (
              <div key={test.id || index} className="bg-white/5 border border-white/10 rounded-[14px] p-5 flex flex-col w-full min-h-46">
                {rating > 0 && (
                  <div className="flex items-center gap-1 mb-3" aria-label={`${rating} out of 5 stars`}>
                    {[...Array(5)].map((_, i) => (
                      <svg key={i} width="13" height="13" viewBox="0 0 13 13" fill={i < rating ? "#73BF44" : "rgba(255,255,255,0.2)"} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                        <path d="M6.5 0L8.463 4.292L13 4.908L9.75 8.35L10.519 13L6.5 10.708L2.481 13L3.25 8.35L0 4.908L4.537 4.292L6.5 0Z" />
                      </svg>
                    ))}
                  </div>
                )}
                <p className="italic font-normal text-[13px] text-white/75 leading-5.25 flex-1">&quot;{test.content || "Testimonial"}&quot;</p>
                <div className="flex items-center gap-3 mt-4">
                  <div className="relative w-9 h-9 rounded-full bg-primary-blue/40 border-[1.1px] border-primary-blue/50 flex items-center justify-center shrink-0 overflow-hidden">
                    <span className="font-bold text-[12px] text-white">{name.slice(0, 2).toUpperCase()}</span>
                    {test.endorser?.avatarUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={test.endorser.avatarUrl} alt="" referrerPolicy="no-referrer" onError={(e) => (e.currentTarget.style.display = "none")} className="absolute inset-0 h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-semibold text-[13px] text-white leading-none flex items-center gap-1.5">
                      {"— "}{name}
                      {(project || projectIdOf(test)) && <FiCheckCircle className="text-primary-green shrink-0" size={12} title="Worked together on this project" aria-label="Worked together on this project" />}
                    </span>
                    {meta && <span className="font-normal text-[11px] text-text-muted mt-1">{meta}</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {!testimonials.length && (
          <div className="flex-1 min-h-32 flex flex-col items-center justify-center gap-1 rounded-[14px] border border-dashed border-white/10 bg-black/10 text-center p-6">
            <p className="font-raleway font-semibold text-[14px] text-white/70">{skillGroups.length ? "No testimonials yet" : "No endorsements or testimonials yet"}</p>
            <p className="font-raleway text-[12px] text-white/40 max-w-sm">
              {isOwnProfile
                ? "Collaborators can endorse your skills while you work together, and write a testimonial once a project is completed."
                : "Collaborators who've worked together on a project can leave endorsements and testimonials here."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
