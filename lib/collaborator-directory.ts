/**
 * Helpers for the collaborator directory (GET /user/collaborators).
 * Filters, sorting and paging happen on the server; this file turns the UI choices into query params
 * and reads the card fields the API returns.
 */
type Loose = Record<string, any>;

export const ALL_ROLES_LABEL = "All Genres"; // legacy label the sidebar uses for "no role filter"
export const PAGE_SIZE = 12;
export const RECENTLY_ACTIVE_DAYS = 30;

/** UI label -> keywords sent as `role` (the server matches them as keywords, ignoring case). */
const ROLE_KEYWORDS: Record<string, string[]> = {
  Producers: ["producer"],
  Engineers: ["engineer"],
  Vocalists: ["vocal", "singer"],
  Instrumentalists: ["instrument", "guitar", "piano", "drum", "bass", "keys", "violin", "sax"],
  Songwriters: ["songwriter", "lyricist"],
  "Mix & Master": ["mix", "master"],
};

export const isAllRoles = (label?: string) => !label || /^all\b/i.test(label.trim());

export const roleLabelsToParam = (labels: string[]): string | undefined => {
  const words = labels
    .filter((l) => !isAllRoles(l))
    .flatMap((l) => ROLE_KEYWORDS[l] ?? [l.toLowerCase().replace(/s$/, "")]);
  return words.length ? Array.from(new Set(words)).join(",") : undefined;
};

/** UI sort label -> API `sort` value. "Most relevant" is the API default (newest). */
export const SORT_PARAMS: Record<string, string> = {
  "Most relevant": "newest",
  "Recently active": "active",
  "Highest Rated": "rating",
  "Most Projects": "projects",
  "Most Endorsed": "endorsements",
};

/** Sorts that depend on ratings being visible (the API falls back to newest while they are hidden). */
const RATING_SORTS = new Set(["Highest Rated", "Most Endorsed"]);

export const getSortOptions = (ratingsVisible: boolean) =>
  Object.keys(SORT_PARAMS).filter((o) => ratingsVisible || !RATING_SORTS.has(o));

/** "3.5+" -> 3.5. With several ticked, the lowest wins (they are "or" choices). */
export const ratingLabelsToMin = (labels: string[]): number | undefined => {
  const nums = labels.map((l) => parseFloat(l)).filter((n) => Number.isFinite(n));
  return nums.length ? Math.min(...nums) : undefined;
};

export interface DirectoryUiState {
  search: string;
  availability: string[];
  roles: string[];
  rating: string[];
  sortLabel: string;
  page: number;
  ratingsVisible: boolean;
}

export function buildDirectoryQuery(ui: DirectoryUiState) {
  const minRating = ui.ratingsVisible ? ratingLabelsToMin(ui.rating) : undefined;
  return {
    name: ui.search || undefined,
    role: roleLabelsToParam(ui.roles),
    openToCollaborate: ui.availability.includes("Open to collaborate") ? "true" : "all",
    verified: ui.availability.includes("Verified only") ? "true" : undefined,
    activeWithinDays: ui.availability.includes("Recently active") ? RECENTLY_ACTIVE_DAYS : undefined,
    minRating,
    sort: SORT_PARAMS[ui.sortLabel] ?? "newest",
    page: ui.page,
    limit: PAGE_SIZE,
  };
}

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : [];

/** Card name: the API always sets displayName now. */
export const getCollaboratorName = (c: Loose) =>
  c.displayName || c.legalName || [c.firstName, c.lastName].filter(Boolean).join(" ") || "CollabDen member";

/** Role line under the name. */
export function getCollaboratorRole(c: Loose): string {
  const primary = strings(c.primaryRoles);
  if (primary.length) return primary.slice(0, 2).join(" · ");
  if (typeof c.role === "string" && c.role.trim()) return c.role.trim();
  const spec = strings(c.specializations);
  if (spec.length) return spec.slice(0, 2).join(" · ");
  if (typeof c.experience === "string" && c.experience.trim()) return c.experience.trim();
  return "Collaborator";
}

const num = (v: unknown): number | null => {
  const n = typeof v === "string" ? parseFloat(v) : (v as number);
  return typeof n === "number" && Number.isFinite(n) ? n : null;
};

/** "Active today" / "Active 3d ago" from lastActiveAt (a day, midnight UTC). */
export function formatLastActive(iso?: string | null): string | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  const days = Math.floor((Date.now() - t) / 86400000);
  if (days <= 0) return "Active today";
  if (days === 1) return "Active yesterday";
  if (days < 30) return `Active ${days}d ago`;
  if (days < 365) return `Active ${Math.floor(days / 30)}mo ago`;
  return null;
}

/** Short stats for the card footer. Ratings come back null when the admin hides them. */
export function getCollaboratorStats(c: Loose): string[] {
  const out: string[] = [];
  const rating = num(c.averageRating);
  if (rating !== null) {
    const reviews = num(c.testimonialCount);
    out.push(`★ ${rating.toFixed(1)}${reviews ? ` (${reviews})` : ""}`);
  }
  const projects = num(c.projectCount);
  if (projects !== null && projects > 0) out.push(`${projects} project${projects === 1 ? "" : "s"}`);
  const endorsements = num(c.endorsementCount);
  if (endorsements !== null && endorsements > 0) out.push(`${endorsements} endorsed`);
  const active = formatLastActive(c.lastActiveAt);
  if (active && out.length < 3) out.push(active);
  return out.slice(0, 3);
}
