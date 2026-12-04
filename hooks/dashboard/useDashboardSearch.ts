import { keepPreviousData, useQuery } from "@tanstack/react-query";
import dashboardService from "@/services/dashboard.service";
import { isSearchable, normalizeQuery } from "@/lib/search-results";
import type { DashboardSearchResponse, SearchType } from "@/types/search.types";

/**
 * Grouped search results. Disabled until the query is searchable (2+ chars).
 * Keeps the previous results on screen while a new query loads, and cancels
 * superseded requests through react-query's abort signal.
 */
export const useDashboardSearch = (rawQuery: string, opts: { types?: SearchType[]; limit?: number; enabled?: boolean } = {}) => {
  const q = normalizeQuery(rawQuery);
  const { types, limit, enabled = true } = opts;

  return useQuery<DashboardSearchResponse>({
    queryKey: ["dashboard", "search", q.toLowerCase(), types?.join(",") ?? "all", limit ?? 5],
    queryFn: ({ signal }) => dashboardService.search({ q, types, limit }, signal),
    enabled: enabled && isSearchable(q),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    retry: 1,
  });
};
