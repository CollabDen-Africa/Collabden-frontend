/**
 * Project marketplace filters. Everything is sent to the backend (GET /projects/marketplace):
 * role, pricingType, deadlineBefore, search, genre, sort and paging are all done on the server.
 */
export interface ProjectFilters {
  roles: string[];
  compensation: string[];
  timeline: string[];
  quick: string[];
}

export const EMPTY_PROJECT_FILTERS: ProjectFilters = { roles: [], compensation: [], timeline: [], quick: [] };

// Owners type required roles as free text, so the server matches these as keywords (ignoring case).
const ROLE_KEYWORDS: Record<string, string[]> = {
  "Vocalist": ["vocal", "singer", "rapper", "topline"],
  "Producer / Beatmaker": ["produc", "beat"],
  "Mixing Engineer": ["mix"],
  "Mastering Engineer": ["master"],
  "Songwriter / Composer": ["songwrit", "composer", "lyric", "writer"],
  "Instrumentalist": ["instrument", "guitar", "piano", "keys", "drum", "bass", "violin", "sax", "percussion"],
  "Sound Designer": ["sound design", "sfx", "foley"],
};

export const ROLE_FILTER_OPTIONS = Object.keys(ROLE_KEYWORDS);
export const COMPENSATION_OPTIONS = ["Fixed budget", "Hourly", "Volunteer"];
/** "Timeline" is now about when the project is due (the API filters on deadline, not on length). */
export const TIMELINE_OPTIONS = ["Due within 1 month", "Due within 3 months", "Due within 6 months", "Due within 1 year"];
export const QUICK_OPTIONS = ["Deadline Soon"];

const TIMELINE_DAYS: Record<string, number> = {
  "Due within 1 month": 30,
  "Due within 3 months": 90,
  "Due within 6 months": 180,
  "Due within 1 year": 365,
};
const DEADLINE_SOON_DAYS = 7;

export const hasActiveFilters = (f: ProjectFilters) =>
  f.roles.length + f.compensation.length + f.timeline.length + f.quick.length > 0;

/** YYYY-MM-DD in the user's local day (the API reads a date-only value as that whole day in Nigerian time). */
const dayString = (daysFromNow: number) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
};

/** Query params for the filters. Ticked options in one group are "any of"; different groups are "and". */
export function projectFilterParams(f: ProjectFilters) {
  const role = Array.from(
    new Set(f.roles.flatMap((label) => ROLE_KEYWORDS[label] || [label.toLowerCase()])),
  ).join(",");
  const pricingType = f.compensation.map((o) => (o === "Fixed budget" ? "fixed" : o.toLowerCase())).join(",");

  // Timeline (widest ticked window) and "Deadline Soon" both limit the deadline: the stricter one wins.
  const windows: number[] = [];
  if (f.timeline.length) windows.push(Math.max(...f.timeline.map((o) => TIMELINE_DAYS[o] ?? 0)));
  if (f.quick.includes("Deadline Soon")) windows.push(DEADLINE_SOON_DAYS);
  const deadlineBefore = windows.length ? dayString(Math.min(...windows)) : undefined;

  return {
    role: role || undefined,
    pricingType: pricingType || undefined,
    deadlineBefore,
  };
}
