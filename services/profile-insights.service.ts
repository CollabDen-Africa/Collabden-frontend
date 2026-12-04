import { proxyAxios } from "@/lib/axios";
import { PROXY_ENDPOINTS } from "@/constants/api-endpoints";

export type InsightsPayload = Record<string, number | { value: number; change?: number | null }>;

const profileInsightsService = {
  /** GET /user/profile/insights -> { insights: { profileViews: { value, change }, ... } } */
  get: async (): Promise<InsightsPayload | null> => {
    const res = await proxyAxios.get(PROXY_ENDPOINTS.PROFILE.INSIGHTS);
    return res.data?.insights ?? res.data?.data?.insights ?? null;
  },

  /** POST /user/profile/:userId/view  (records that the signed-in user viewed someone else's profile) */
  recordView: async (userId: string): Promise<void> => {
    await proxyAxios.post(PROXY_ENDPOINTS.PROFILE.VIEW(userId));
  },
};

export default profileInsightsService;
