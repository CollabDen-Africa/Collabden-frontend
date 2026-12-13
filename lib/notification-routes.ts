/**
 * One place that decides where a notification takes you.
 * The backend sends raw links (e.g. /projects/:id/applications, /profile/:id) that don't exist as pages in the
 * frontend, so we translate them. Used by the notifications page AND the notification list items/bell.
 *
 * Add new rules to RULES (first match wins). Each rule gets the cleaned path + the notification text.
 */
export interface NotificationLike {
  type?: string | null;
  title?: string | null;
  message?: string | null;
  link?: string | null;
  actionLink?: string | null;
  metadata?: Record<string, any> | null;
}

/** Fallback when the backend sent no link */
const TYPE_ROUTES: Record<string, string> = {
  MESSAGE: "/messages",
  INVITE: "/connections",
  PROJECT_CREATED: "/workspace",
  TASK_ASSIGNED: "/workspace/tasks",
  SYSTEM: "/dashboard",
  // Deadline notifications (normally they carry a /projects/:id link, which the rules below translate)
  PROJECT_DEADLINE_CHANGED: "/workspace",
  MILESTONE_DUE_DATE_CHANGED: "/workspace/payment",
  ESCROW_FUNDING_DEADLINE_APPROACHING: "/workspace/payment",
  ESCROW_FUNDING_DEADLINE_PASSED: "/workspace/payment",
};

interface Ctx {
  path: string;
  search: URLSearchParams;
  text: string;
  /** captured project id from /projects/:id/... */
  projectId?: string;
}

const has = (text: string, re: RegExp) => re.test(text);

const RULES: { match: (c: Ctx) => boolean; to: (c: Ctx) => string }[] = [
  // --- Messages ---
  { match: (c) => /^\/messages\/chat\/[^/]+/.test(c.path), to: () => "/messages" },
  { match: (c) => /^\/projects\/[^/]+\/messages/.test(c.path), to: (c) => `/workspace/messages?projectId=${c.projectId}` },

  // --- Profile things: endorsements / testimonials stay on your own profile ---
  { match: (c) => /^\/profile(\/|$)/.test(c.path) && has(c.text, /endorse|testimonial/), to: () => "/profile" },
  // --- Connections: requests AND acceptances both go to the connections page ---
  { match: (c) => has(c.text, /connection|connect with you|connected with you/) && !has(c.text, /endorse|testimonial/), to: () => "/connections" },
  // someone else's profile (anything else)
  { match: (c) => /^\/profile\/[^/]+/.test(c.path), to: (c) => `/profile?id=${c.path.split("/")[2]}` },

  // --- Royalties: split proposed / changed / accepted / rejected -> workspace Royalties tab ---
  { match: (c) => /^\/projects\/[^/]+\/royalt/.test(c.path), to: (c) => `/workspace/royalties?projectId=${c.projectId}` },
  { match: (c) => !!c.projectId && has(c.text, /royalt/), to: (c) => `/workspace/royalties?projectId=${c.projectId}` },

  // --- Project applications ---
  // Owner: someone applied -> workspace settings > applications tab
  {
    match: (c) => /^\/projects\/[^/]+\/applications/.test(c.path) && !has(c.text, /accepted|declined|rejected|cancel/),
    to: (c) => `/workspace?projectId=${c.projectId}&settings=applications`,
  },
  // Applicant: decision on your application / an invitation to a project -> dashboard Projects (tracker lives there)
  { match: (c) => /^\/projects\/[^/]+\/applications/.test(c.path), to: () => "/projects" },
  { match: (c) => has(c.text, /invited you|invitation|invite you/) && has(c.text, /project/), to: () => "/projects" },

  // --- Payments ---
  { match: (c) => /^\/projects\/[^/]+\/(payment|payments|escrow)/.test(c.path), to: (c) => `/workspace/payment?projectId=${c.projectId}` },
  { match: (c) => c.path.includes("/wallet"), to: () => "/payment/wallet" },
  { match: (c) => c.path.includes("/escrow"), to: (c) => c.path.replace("/escrow", "/payment") + (c.search.toString() ? `?${c.search}` : "") },

  // --- Other project areas ---
  { match: (c) => /^\/projects\/[^/]+\/agreements/.test(c.path), to: (c) => `/workspace/agreements?projectId=${c.projectId}` },
  { match: (c) => c.path.includes("/agreements"), to: () => "/workspace/agreements" },
  { match: (c) => /^\/projects\/[^/]+\/tasks/.test(c.path), to: (c) => `/workspace/tasks?projectId=${c.projectId}` },
  { match: (c) => /^\/projects\/[^/]+\/?$/.test(c.path), to: (c) => `/workspace?projectId=${c.projectId}` },
];

/** Strips origin/hash, makes sure there is a leading slash. Returns null for empty input. */
const cleanLink = (link?: string | null): { path: string; search: URLSearchParams } | null => {
  if (!link || typeof link !== "string") return null;
  try {
    const u = new URL(link.trim(), "http://local.invalid");
    const path = (u.pathname.replace(/\/+$/, "") || "/");
    return { path, search: u.searchParams };
  } catch {
    return null;
  }
};

export const resolveNotificationRoute = (n: NotificationLike): string => {
  const fallback = TYPE_ROUTES[String(n.type || "").toUpperCase()] || "/dashboard";
  const cleaned = cleanLink(n.link) || cleanLink(n.actionLink);
  const text = `${n.title || ""} ${n.message || ""}`.toLowerCase();

  // No link at all: text can still tell us (e.g. "X wants to connect")
  const path = cleaned?.path ?? "";
  const search = cleaned?.search ?? new URLSearchParams();
  const ctx: Ctx = { path, search, text, projectId: path.match(/^\/projects\/([^/]+)/)?.[1] };

  for (const rule of RULES) {
    if (!cleaned && !has(text, /connection|connect with you|invited you|invitation|invite you/)) break;
    if (rule.match(ctx)) return rule.to(ctx);
  }
  if (!cleaned) return fallback;
  return path + (search.toString() ? `?${search}` : "");
};
