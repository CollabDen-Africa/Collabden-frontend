import { useMutation, useQueryClient } from "@tanstack/react-query";
import { proxyAxios } from "@/lib/axios";
import { PROXY_ENDPOINTS } from "@/constants/api-endpoints";

/**
 * Hides activity entries from the caller's own project feed.
 * Other members still see them. Send { ids } (max 100) or { all: true }.
 */
export const useClearProjectActivities = (projectId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { ids: string[] } | { all: true }): Promise<number> => {
      const res = await proxyAxios.post(PROXY_ENDPOINTS.PROJECTS.ACTIVITIES_CLEAR(projectId), params);
      return Number((res.data?.data ?? res.data)?.cleared ?? 0);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects", projectId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
};
