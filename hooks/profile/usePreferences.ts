import { useMutation, useQueryClient } from "@tanstack/react-query";
import preferencesService from "@/services/preferences.service";

/**
 * Saves the theme on the account. The caller shows its own messages (toast:false), because "default"
 * may be rejected by a backend that doesn't have it yet and that case is handled quietly.
 */
export const useUpdateThemePreference = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (theme: string) => preferencesService.updateTheme(theme),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    meta: { errorContext: "profile.preferences", toast: false },
  });
};
