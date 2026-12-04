import type { DashboardSearchResponse, SearchType } from "@/types/search.types";
import { SEARCH_TYPES } from "@/types/search.types";

/** Backend rules */
export const MIN_QUERY_LENGTH = 2;
export const MAX_QUERY_LENGTH = 100;
export const PREVIEW_LIMIT = 5;
export const TAB_LIMIT = 20;

export const normalizeQuery = (raw: string) => raw.trim().slice(0, MAX_QUERY_LENGTH);
export const isSearchable = (raw: string) => normalizeQuery(raw).length >= MIN_QUERY_LENGTH;

export const parseSearchType = (raw: string | null | undefined): SearchType | "all" =>
  (SEARCH_TYPES as string[]).includes(raw ?? "") ? (raw as SearchType) : "all";

export const TYPE_LABEL: Record<SearchType, string> = {
  projects: "Projects",
  collaborators: "People",
  agreements: "Agreements",
  tasks: "Tasks",
  files: "Files",
};

export function countByType(data?: DashboardSearchResponse | null) {
  const out: Partial<Record<SearchType, { count: number; hasMore: boolean }>> = {};
  if (!data) return out;
  for (const t of SEARCH_TYPES) {
    const g = data.results?.[t];
    if (g) out[t] = { count: g.items.length, hasMore: g.hasMore };
  }
  return out;
}

export const totalCount = (data?: DashboardSearchResponse | null) =>
  Object.values(countByType(data)).reduce((n, g) => n + (g?.count ?? 0), 0);

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Split text around case-insensitive matches of q, for rendering <mark> without innerHTML. */
export function splitHighlight(text: string, q: string): { text: string; match: boolean }[] {
  const needle = normalizeQuery(q);
  if (!text || !needle) return [{ text: text ?? "", match: false }];
  const parts = text.split(new RegExp(`(${escapeRegExp(needle)})`, "ig"));
  return parts.filter(Boolean).map((p) => ({ text: p, match: p.toLowerCase() === needle.toLowerCase() }));
}

export function formatBytes(n?: number | null): string {
  if (!n || n <= 0) return "";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v >= 10 || i === 0 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}

export function timeAgo(iso?: string | null, now = Date.now()): string {
  if (!iso) return "";
  const diff = now - new Date(iso).getTime();
  if (Number.isNaN(diff)) return "";
  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export const humanize = (s?: string | null) =>
  s ? s.toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) : "";

export const personName = (p: { displayName?: string | null; firstName?: string | null; lastName?: string | null }) =>
  p.displayName || [p.firstName, p.lastName].filter(Boolean).join(" ") || "Unknown user";

/** Where each hit opens. Workspace pages pick the project from ?projectId=. */
export const hrefs = {
  project: (id: string) => `/workspace?projectId=${encodeURIComponent(id)}`,
  person: (id: string) => `/profile?id=${encodeURIComponent(id)}`,
  agreement: (projectId: string) => `/workspace/agreements?projectId=${encodeURIComponent(projectId)}`,
  task: (projectId: string) => `/workspace/tasks?projectId=${encodeURIComponent(projectId)}`,
  file: (projectId: string) => `/workspace/files?projectId=${encodeURIComponent(projectId)}`,
};
