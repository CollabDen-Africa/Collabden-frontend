import { useQuery } from "@tanstack/react-query";
import configService, { DEFAULT_PUBLIC_CONFIG } from "@/services/config.service";

/** Public limits and marketplace switches. Always returns a usable config (defaults until loaded). */
export const usePublicConfig = () => {
  const query = useQuery({
    queryKey: ["config"],
    queryFn: () => configService.get(),
    staleTime: 5 * 60 * 1000,
    retry: 1,
    meta: { toast: false },
  });
  return { config: query.data ?? DEFAULT_PUBLIC_CONFIG, isLoaded: Boolean(query.data) };
};
