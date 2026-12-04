import { proxyAxios } from "@/lib/axios";
import { PROXY_ENDPOINTS } from "@/constants/api-endpoints";
import type { RoyaltySettingsResponse, RoyaltySplit, UpdateRoyaltySplitInput } from "@/types/royalty.types";

const royaltyService = {
  /**
   * Get royalty splits for a project.
   */
  getProjectSplits: async (projectId: string): Promise<RoyaltySettingsResponse> => {
    const response = await proxyAxios.get(PROXY_ENDPOINTS.ROYALTIES.SPLITS(projectId));
    return response.data?.data || response.data;
  },

  /**
   * Configure / update royalty splits for a project (Owner only).
   */
  updateProjectSplits: async (
     projectId: string,
     splits: UpdateRoyaltySplitInput[],
   ): Promise<RoyaltySettingsResponse> => {
     const response = await proxyAxios.put(PROXY_ENDPOINTS.ROYALTIES.SPLITS(projectId), { splits });
     return response.data?.data || response.data;
   },
 
   /** A collaborator accepts or rejects their own split. */
   respondToSplit: async (
     projectId: string,
     decision: "ACCEPT" | "REJECT",
     comment?: string,
   ): Promise<RoyaltySplit> => {
     const response = await proxyAxios.post(PROXY_ENDPOINTS.ROYALTIES.RESPOND(projectId), {
       decision,
       ...(comment?.trim() ? { comment: comment.trim() } : {}),
     });
     return response.data?.split || response.data?.data || response.data;
   },
 };

export default royaltyService;