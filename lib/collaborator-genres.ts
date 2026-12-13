/**
 * Genres shown on a collaborator card: only what the person has listed on their
 * profile, plus the genres of projects they are part of. Nothing else.
 * Accepts a few likely API shapes so it works before the backend is final.
 */
type Loose = Record<string, any>;

const clean = (v: unknown): string | null => {
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (!t || /^all genres$/i.test(t)) return null;
  return t;
};

export function getCollaboratorGenres(creator: Loose): string[] {
  const out = new Map<string, string>(); // lower-case key -> display value
  const add = (v: unknown) => {
    const g = clean(v);
    if (g && !out.has(g.toLowerCase())) out.set(g.toLowerCase(), g);
  };

  // 1. Genres the user listed themselves
  (Array.isArray(creator.genres) ? creator.genres : []).forEach(add);

  // 2. Genres of projects they own / collaborate on
  (Array.isArray(creator.projectGenres) ? creator.projectGenres : []).forEach(add);
  for (const key of ["projects", "ownedProjects", "collaborations"]) {
    (Array.isArray(creator[key]) ? creator[key] : []).forEach((p: Loose) =>
      add(p?.genre ?? p?.project?.genre)
    );
  }

  return Array.from(out.values());
}
