/**
 * Role helpers for the collaborator marketplace.
 * The list endpoint may return `primaryRoles` / `role` / `specializations`
 * (see the backend list). Until it does, we fall back to `experience` and skills.
 */
type Loose = Record<string, any>;

export const ALL_ROLES = "All roles";
export const ROLE_OPTIONS = [ALL_ROLES, "Producers", "Engineers", "Vocalists", "Instrumentalists", "Songwriters", "Mix & Master"];

const ROLE_KEYWORDS: Record<string, string[]> = {
  Producers: ["producer"],
  Engineers: ["engineer"],
  Vocalists: ["vocal", "singer"],
  Instrumentalists: ["instrument", "guitar", "piano", "drum", "bass", "keys", "violin", "sax"],
  Songwriters: ["songwriter", "lyricist"],
  "Mix & Master": ["mix", "master"],
};

/** True for "All roles" and the legacy "All Genres" label. */
export const isAllRoles = (label?: string) => !label || /^all\b/i.test(label.trim());

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : [];

/** The role line shown under the name on a card. */
export function getCollaboratorRole(creator: Loose): string {
  const primary = strings(creator.primaryRoles);
  if (primary.length) return primary.slice(0, 2).join(" · ");
  if (typeof creator.role === "string" && creator.role.trim()) return creator.role.trim();
  const spec = strings(creator.specializations);
  if (spec.length) return spec.slice(0, 2).join(" · ");
  if (typeof creator.experience === "string" && creator.experience.trim()) return creator.experience.trim();
  return "Collaborator";
}

/** Does this collaborator match one of the selected role labels? */
export function matchesRoles(creator: Loose, labels: string[]): boolean {
  const active = labels.filter((l) => !isAllRoles(l));
  if (active.length === 0) return true;
  const haystack = [
    ...strings(creator.primaryRoles),
    ...strings(creator.specializations),
    ...strings(creator.skills),
    creator.role,
    creator.experience,
  ]
    .filter((x) => typeof x === "string")
    .join(" | ")
    .toLowerCase();
  return active.some((label) => {
    const words = ROLE_KEYWORDS[label] ?? [label.toLowerCase().replace(/s$/, "")];
    return words.some((w) => haystack.includes(w));
  });
}

const num = (v: unknown): number | null => {
  const n = typeof v === "string" ? parseFloat(v) : (v as number);
  return typeof n === "number" && Number.isFinite(n) ? n : null;
};

/** Optional stats the backend may return (see backend list). All null until then. */
export function getCollaboratorStats(creator: Loose) {
  return {
    rating: num(creator.averageRating ?? creator.avgRating ?? creator.rating),
    reviewCount: num(creator.testimonialCount ?? creator.reviewCount),
    projectCount: num(creator.projectCount ?? creator._count?.projects),
    endorsementCount: num(creator.endorsementCount),
  };
}
