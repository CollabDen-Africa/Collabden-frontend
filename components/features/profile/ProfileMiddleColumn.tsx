"use client";
import { useState } from "react";
import { FiGrid, FiList, FiPlus, FiExternalLink, FiTrash2 } from "react-icons/fi";
import { useProfile } from "@/hooks/profile/useProfile";

export interface PortfolioItem {
  id: string;
  title: string;
  role?: string;
  status?: string;
  image?: string;
  /** Pre-formatted date such as "Mar 2024" */
  date?: string;
  /**
   * "link" = an external link saved to the portfolio; defaults to a platform project.
   * Links are stored as plain URLs (id = the url), so the card loads its own preview.
   */
  kind?: "project" | "link";
  url?: string;
}

interface ProfileMiddleColumnProps {
  bio?: string | null;
  yearsOfExperience?: string | number | null;
  creativePhilosophy?: string | null;
  portfolio?: PortfolioItem[];
  isOwnProfile?: boolean;
  onAddLink?: () => void;
  onRemoveLink?: (id: string) => void;
  removingId?: string | null;
}

// Status pill colours: completed = green, in progress = blue, anything else = neutral
const statusStyle = (status?: string) => {
  const s = (status || "").toLowerCase().replace(/[_\s-]/g, "");
  if (s === "inprogress" || s === "active" || s === "ongoing") return "bg-primary-blue";
  if (s === "completed" || s === "published" || s === "") return "bg-primary-green";
  return "bg-white/20";
};

const statusLabel = (status?: string) => {
  if (!status) return "Completed";
  const words = status.replace(/[_-]+/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const subtitleOf = (item: PortfolioItem) =>
  [item.role || (item.kind === "link" ? undefined : "Portfolio project"), item.date].filter(Boolean).join(" · ");

/** Only real web addresses are ever used as a link target */
const safeHref = (url?: string) => (url && /^https?:\/\//i.test(url) ? url : undefined);

const hostOf = (url?: string) => {
  try {
    return new URL(url || "").hostname.replace(/^www\./, "");
  } catch {
    return url || "";
  }
};

/**
 * Links are saved as bare URLs, so each link card fetches its own preview (title, image, site name)
 * through server route. While it loads, or if the page can't be read, the card shows the domain.
 */
function useResolvedItem(item: PortfolioItem): PortfolioItem {
  const { useLinkPreview } = useProfile();
  const isLink = item.kind === "link";
  const { data } = useLinkPreview(isLink ? item.url || "" : "");
  if (!isLink) return item;
  const host = hostOf(item.url);
  return { ...item, title: data?.title || host, role: data?.siteName || host, image: data?.image || undefined };
}

function CardImage({ src }: { src?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />;
}

function RemoveButton({ item, onRemove, busy }: { item: PortfolioItem; onRemove?: (id: string) => void; busy: boolean }) {
  const [confirming, setConfirming] = useState(false);
  if (!onRemove || item.kind !== "link") return null;
  return (
    <button
      type="button"
      disabled={busy}
      aria-label={confirming ? `Confirm removing ${item.title}` : `Remove ${item.title}`}
      onClick={(e) => {
        e.preventDefault(); // the card itself is a link
        e.stopPropagation();
        if (!confirming) return setConfirming(true);
        onRemove(item.id);
      }}
      onBlur={() => setConfirming(false)}
      className={`absolute top-2 left-2 z-30 flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold text-white transition-opacity md:opacity-0 group-hover:opacity-100 focus:opacity-100 ${confirming ? "bg-red-500 opacity-100" : "bg-black/60 hover:bg-black/80"} disabled:opacity-50`}
    >
      <FiTrash2 size={11} />
      {busy ? "Removing…" : confirming ? "Confirm" : "Remove"}
    </button>
  );
}

function GridCard({ item: rawItem, onRemove, busy }: { item: PortfolioItem; onRemove?: (id: string) => void; busy: boolean }) {
  const item = useResolvedItem(rawItem);
  const href = item.kind === "link" ? safeHref(item.url) : undefined;
  const body = (
    <>
      <div className="absolute inset-0 bg-zinc-800" />
      <CardImage src={item.image} />
      <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent z-10" />
      {item.kind === "link" ? (
        <div className="absolute top-2 right-2 z-20 flex h-6 w-6 items-center justify-center rounded-full bg-black/50 text-white/80"><FiExternalLink size={12} /></div>
      ) : (
        <div className={`absolute top-2 right-2 px-2.5 py-0.5 rounded-[30px] shadow-sm z-20 ${statusStyle(item.status)}`}>
          <span className="font-raleway font-semibold text-[10px] text-white tracking-wide">{statusLabel(item.status)}</span>
        </div>
      )}
      <div className="absolute bottom-4 left-4 right-4 flex flex-col z-20">
        <span className="font-raleway font-bold text-[14px] text-white leading-5.25 wrap-break-word line-clamp-2">{item.title}</span>
        <span className="font-raleway font-normal text-[12px] text-white/60 leading-4.5 mt-1 truncate">{subtitleOf(item)}</span>
      </div>
    </>
  );
  const cls = "h-45 border border-white/10 rounded-[14px] relative overflow-hidden group cursor-pointer block";
  return (
    <div className="relative group">
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{body}</a>
      ) : (
        <div className={cls}>{body}</div>
      )}
      <RemoveButton item={item} onRemove={onRemove} busy={busy} />
    </div>
  );
}

function ListRow({ item: rawItem, onRemove, busy }: { item: PortfolioItem; onRemove?: (id: string) => void; busy: boolean }) {
  const item = useResolvedItem(rawItem);
  const href = item.kind === "link" ? safeHref(item.url) : undefined;
  const cls = "flex flex-row items-center gap-4 p-2.5 border border-white/10 rounded-[14px] bg-black/20 hover:bg-white/5 transition-all cursor-pointer group";
  const body = (
    <>
      <div className="relative w-27.5 h-18.75 rounded-[10px] bg-zinc-800 shrink-0 border border-white/5 overflow-hidden">
        <CardImage src={item.image} />
      </div>
      <div className="flex flex-col flex-1 justify-center min-w-0">
        <span className="font-raleway font-bold text-[15px] text-white truncate">{item.title}</span>
        <span className="font-raleway font-normal text-[13px] text-white/60 mt-1 truncate">{subtitleOf(item)}</span>
      </div>
      {item.kind === "link" ? (
        <FiExternalLink className="text-white/50 shrink-0 mr-1.5" size={14} />
      ) : (
        <div className="px-3 py-1 rounded-[30px] shadow-sm shrink-0 mr-1.5 bg-primary-green/10 text-primary-green border border-primary-green/20">
          <span className="font-raleway font-bold text-[10px] tracking-wide ">{statusLabel(item.status)}</span>
        </div>
      )}
    </>
  );
  return (
    <div className="relative group">
      {href ? <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{body}</a> : <div className={cls}>{body}</div>}
      <RemoveButton item={item} onRemove={onRemove} busy={busy} />
    </div>
  );
}

export default function ProfileMiddleColumn({
  bio,
  yearsOfExperience,
  creativePhilosophy,
  portfolio = [],
  isOwnProfile = false,
  onAddLink,
  onRemoveLink,
  removingId = null,
}: ProfileMiddleColumnProps) {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const canAdd = isOwnProfile && Boolean(onAddLink);
  const removeHandler = isOwnProfile ? onRemoveLink : undefined;

  const toggle = (mode: "grid" | "list", label: string, Icon: typeof FiGrid) => (
    <button
      type="button"
      aria-label={label}
      aria-pressed={viewMode === mode}
      onClick={() => setViewMode(mode)}
      className={`rounded-[10px] w-7.75 h-7.75 flex items-center justify-center transition-all ${
        viewMode === mode ? "bg-primary-green/20 text-primary-green border border-primary-green" : "text-white/40 hover:text-white border border-transparent"
      }`}
    >
      <Icon size={15} />
    </button>
  );

  return (
    <div className="flex flex-col gap-6 w-full h-full">
      {/* About Section */}
      <div className="w-full bg-white/5 border border-white/10 rounded-[35px] p-6 flex flex-col relative backdrop-blur-md">
        <h2 className="font-raleway font-bold text-[18px] text-white mb-4">About</h2>
        <p className="font-raleway font-normal text-[14px] text-white/70 leading-5.75 flex-1">
          {bio || "Add a bio in Account Settings to tell collaborators about your work and creative process."}
        </p>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 mt-4">
          <div className="flex-1 bg-white/5 rounded-[14px] p-4 flex flex-col justify-center">
            <span className="font-raleway font-normal text-[12px] text-white/40">Years of Experience</span>
            <span className="font-raleway font-bold text-[20px] text-white mt-1">
              {yearsOfExperience ? `${yearsOfExperience}${/^\d+$/.test(String(yearsOfExperience)) ? "+" : ""}` : "Not set"}
            </span>
          </div>
          <div className="flex-1 bg-white/5 rounded-[14px] p-4 flex flex-col justify-center">
            <span className="font-raleway font-normal text-[12px] text-white/40">Creative Philosophy</span>
            <span className="font-raleway font-medium text-[13px] text-white/80 leading-5 mt-1">
              {creativePhilosophy ? `“${creativePhilosophy.replace(/^["“]+|["”]+$/g, "")}”` : "Not set"}
            </span>
          </div>
        </div>
      </div>

      {/* Portfolio Section: stretches to fill the column, empty or not */}
      <div className="w-full flex-1 bg-white/5 border border-white/10 rounded-[35px] p-6 flex flex-col backdrop-blur-md">
        <div className="flex justify-between items-center gap-3 mb-5">
          <h2 className="font-raleway font-bold text-[18px] text-white">Portfolio</h2>
          <div className="flex items-center gap-2">
            {canAdd && (
              <button
                type="button"
                onClick={onAddLink}
                className="flex items-center gap-1.5 h-9.5 rounded-[14px] border border-white/10 bg-white/5 px-3 text-[12px] font-semibold text-white hover:bg-white/10 transition-colors"
              >
                <FiPlus size={14} /> Add link
              </button>
            )}
            <div className="flex items-center gap-2 bg-white/5 p-1 rounded-[14px]">
              {toggle("grid", "Grid view", FiGrid)}
              {toggle("list", "List view", FiList)}
            </div>
          </div>
        </div>

        {!portfolio.length && (
          <div className="flex-1 min-h-64 flex flex-col items-center justify-center gap-3 rounded-[14px] border border-dashed border-white/10 bg-black/10 text-center p-6">
            <p className="font-raleway font-semibold text-[14px] text-white/70">No portfolio projects yet</p>
            <p className="font-raleway text-[12px] text-white/40 max-w-xs">
              {canAdd ? "Add links to your work and they'll appear here as preview cards." : "Projects and links added to this portfolio will appear here as preview cards."}
            </p>
            {canAdd && (
              <button type="button" onClick={onAddLink} className="mt-1 flex items-center gap-1.5 rounded-full bg-primary-green px-5 py-2 text-[12px] font-semibold text-white hover:brightness-110">
                <FiPlus size={14} /> Add your first link
              </button>
            )}
          </div>
        )}

        {portfolio.length > 0 && viewMode === "grid" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in duration-300">
            {portfolio.map((item) => (
              <GridCard key={`${item.kind ?? "project"}-${item.id}`} item={item} onRemove={removeHandler} busy={removingId === item.id} />
            ))}
          </div>
        )}

        {portfolio.length > 0 && viewMode === "list" && (
          <div className="flex flex-col gap-3 animate-in fade-in duration-300">
            {portfolio.map((item) => (
              <ListRow key={`${item.kind ?? "project"}-${item.id}`} item={item} onRemove={removeHandler} busy={removingId === item.id} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
