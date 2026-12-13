import { proxyAxios } from "@/lib/axios";
import { PROXY_ENDPOINTS } from "@/constants/api-endpoints";
import type { Notification, ApiResponse } from "@/types/api.types";

const notificationService = {
  /**
   * Fetch all notifications for the authenticated user.
   */
  getAll: async (): Promise<Notification[]> => {
    const response = await proxyAxios.get<ApiResponse<Notification[]>>(
      PROXY_ENDPOINTS.NOTIFICATIONS.LIST
    );
    const raw = response.data;
    if (Array.isArray(raw)) return raw;
    if (raw.data && Array.isArray(raw.data)) return raw.data;
    return [];
  },

  /**
   * Mark all notifications as read for the authenticated user.
   */
  markAllRead: async (): Promise<void> => {
    await proxyAxios.patch(PROXY_ENDPOINTS.NOTIFICATIONS.READ_ALL);
  },

  /**
   * Mark a single notification as read by ID.
   */
  markOneRead: async (id: string): Promise<Notification> => {
    const response = await proxyAxios.patch<ApiResponse<Notification>>(
      PROXY_ENDPOINTS.NOTIFICATIONS.READ_ONE(id)
    );
    return response.data.data || (response.data as unknown as Notification);
  },

  /**
  * Clear selected notifications ({ ids }) or all of them ({ all: true }).
  * Returns how many were cleared.
  */
  clear: async (params: { ids: string[] } | { all: true }): Promise<number> => {
    const response = await proxyAxios.post(PROXY_ENDPOINTS.NOTIFICATIONS.CLEAR, params);
      const d: any = response.data?.data ?? response.data;
      return Number(d?.cleared ?? d?.count ?? 0);
    },
};

export default notificationService;
