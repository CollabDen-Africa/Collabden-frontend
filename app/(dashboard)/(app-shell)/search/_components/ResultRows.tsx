import Link from "next/link";
import type { ReactNode } from "react";
import { FiCheckSquare, FiFile, FiFileText, FiFolder } from "react-icons/fi";
import Avatar from "@/components/ui/Avatar";
import Highlight from "./Highlight";
import { formatBytes, hrefs, humanize, personName, timeAgo } from "@/lib/search-results";
import type { AgreementHit, CollaboratorHit, FileHit, ProjectHit, TaskHit } from "@/types/search.types";

const rowClass =
  "group flex items-center gap-4 p-4 rounded-[20px] bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/15 transition-colors focus-visible:outline-none focus-visible:border-primary-green";

const Icon = ({ children }: { children: ReactNode }) => (
  <div className="w-10 h-10 rounded-[12px] bg-black/40 flex items-center justify-center shrink-0 text-primary-green">
    {children}
  </div>
);

const Pill = ({ children }: { children: ReactNode }) => (
  <span className="shrink-0 px-2.5 py-0.5 rounded-full border border-white/10 bg-white/5 font-sans text-[11px] font-semibold text-white/70">
    {children}
  </span>
);

const Meta = ({ children }: { children: ReactNode }) => (
  <span className="font-sans text-[12px] text-white/50 truncate">{children}</span>
);

export function ProjectRow({ hit, q }: { hit: ProjectHit; q: string }) {
  return (
    <Link href={hrefs.project(hit.id)} className={rowClass}>
      <Icon><FiFolder size={18} /></Icon>
      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
        <span className="font-raleway font-bold text-[15px] text-white truncate"><Highlight text={hit.name} query={q} /></span>
        {hit.description && (
          <span className="font-sans text-[13px] text-white/60 line-clamp-1"><Highlight text={hit.description} query={q} /></span>
        )}
        <Meta>{[hit.genre, `Updated ${timeAgo(hit.updatedAt)}`].filter(Boolean).join(" · ")}</Meta>
      </div>
      {hit.status && <Pill>{humanize(hit.status)}</Pill>}
    </Link>
  );
}

export function PersonRow({ hit, q }: { hit: CollaboratorHit; q: string }) {
  const name = personName(hit);
  return (
    <Link href={hrefs.person(hit.id)} className={rowClass}>
      <Avatar name={name} src={hit.avatarUrl ?? undefined} className="w-10 h-10 text-[14px] shrink-0" />
      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
        <span className="font-raleway font-bold text-[15px] text-white truncate"><Highlight text={name} query={q} /></span>
        {hit.role && <Meta>{hit.role}</Meta>}
      </div>
    </Link>
  );
}

export function AgreementRow({ hit, q }: { hit: AgreementHit; q: string }) {
  return (
    <Link href={hrefs.agreement(hit.projectId)} className={rowClass}>
      <Icon><FiFileText size={18} /></Icon>
      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
        <span className="font-raleway font-bold text-[15px] text-white truncate"><Highlight text={hit.title} query={q} /></span>
        <Meta>{[hit.project?.name, `Updated ${timeAgo(hit.updatedAt)}`].filter(Boolean).join(" · ")}</Meta>
      </div>
      <Pill>{humanize(hit.status)}</Pill>
    </Link>
  );
}

export function TaskRow({ hit, q }: { hit: TaskHit; q: string }) {
  const due = hit.dueDate ? `Due ${new Date(hit.dueDate).toLocaleDateString(undefined, { day: "numeric", month: "short" })}` : "";
  return (
    <Link href={hrefs.task(hit.projectId)} className={rowClass}>
      <Icon><FiCheckSquare size={18} /></Icon>
      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
        <span className="font-raleway font-bold text-[15px] text-white truncate"><Highlight text={hit.title} query={q} /></span>
        <Meta>{[hit.project?.name, due, hit.priority && `${humanize(hit.priority)} priority`].filter(Boolean).join(" · ")}</Meta>
      </div>
      {hit.status && <Pill>{humanize(hit.status)}</Pill>}
    </Link>
  );
}

export function FileRow({ hit, q }: { hit: FileHit; q: string }) {
  return (
    <Link href={hrefs.file(hit.projectId)} className={rowClass}>
      <Icon><FiFile size={18} /></Icon>
      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
        <span className="font-raleway font-bold text-[15px] text-white truncate"><Highlight text={hit.name} query={q} /></span>
        <Meta>{[hit.project?.name, formatBytes(hit.size), `Updated ${timeAgo(hit.updatedAt)}`].filter(Boolean).join(" · ")}</Meta>
      </div>
    </Link>
  );
}
