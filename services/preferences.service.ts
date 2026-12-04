import { proxyAxios } from "@/lib/axios";
import { PROXY_ENDPOINTS } from "@/constants/api-endpoints";

const preferencesService = {
  /** GET /user/profile/preferences -> { preferences: { theme } } */
  get: async (): Promise<{ theme: string }> => {
    const res = await proxyAxios.get(PROXY_ENDPOINTS.PROFILE.PREFERENCES);
    return res.data?.preferences ?? res.data;
  },

  /** PATCH /user/profile/preferences { theme } (case-insensitive: LIGHT | DARK | SYSTEM [| DEFAULT]) */
  updateTheme: async (theme: string): Promise<{ theme: string }> => {
    const res = await proxyAxios.patch(PROXY_ENDPOINTS.PROFILE.PREFERENCES, { theme });
    return res.data?.preferences ?? res.data;
  },
};

export default preferencesService;
