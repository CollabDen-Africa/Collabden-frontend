import { proxyAxios } from "@/lib/axios";
import { PROXY_ENDPOINTS } from "@/constants/api-endpoints";
import type { DashboardData, ApiResponse } from "@/types/api.types";
import type { DashboardSearchParams, DashboardSearchResponse } from "@/types/search.types";

const dashboardService = {
  /**
   * Fetch aggregated dashboard data for the authenticated user.
   */
  getDashboard: async (): Promise<DashboardData> => {
    const response = await proxyAxios.get<ApiResponse<DashboardData>>(
      PROXY_ENDPOINTS.DASHBOARD.ROOT
    );
    return response.data.data || (response.data as unknown as DashboardData);
  },

  /**
   * Search the user's projects, people, agreements, tasks and files.
   * Backend rules: q 2-100 chars, limit 1-20 per group, types comma-separated.
   */
  search: async (
    { q, types, limit }: DashboardSearchParams,
    signal?: AbortSignal
  ): Promise<DashboardSearchResponse> => {
    const response = await proxyAxios.get(PROXY_ENDPOINTS.DASHBOARD.SEARCH, {
      params: {
        q,
        ...(limit ? { limit } : {}),
        ...(types?.length ? { types: types.join(",") } : {}),
      },
      signal,
    });
    return response.data?.data ?? response.data;
  },
};

export default dashboardService;
