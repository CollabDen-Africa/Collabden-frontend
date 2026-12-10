import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import profileInsightsService from "@/services/profile-insights.service";

/** Own-profile analytics. Quietly returns null if the backend doesn't have the endpoint yet. */
export const useProfileInsights = (enabled: boolean) =>
  useQuery({
    queryKey: ["profile", "insights"],
    queryFn: () => profileInsightsService.get().catch(() => null),
    enabled,
    staleTime: 60_000,
  });

/**
 * Counts a profile view once per browser tab session per profile (so refreshing or bouncing back and forth
 * doesn't inflate the number). The backend should also ignore self-views and dedupe per viewer.
 */
export const useRecordProfileView = (profileId?: string | null, isOwnProfile?: boolean) => {
  useEffect(() => {
    if (!profileId || isOwnProfile) return;
    const key = `profile_view_${profileId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* storage unavailable: still record once per mount */
    }
    profileInsightsService.recordView(profileId).catch(() => {});
  }, [profileId, isOwnProfile]);
};
