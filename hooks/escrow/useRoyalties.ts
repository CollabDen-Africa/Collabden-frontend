import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import royaltyService from "@/services/royalty.service";
import type { UpdateRoyaltySplitInput } from "@/types/royalty.types";

// Nested under ["projects", projectId] so the many existing
// invalidateQueries({ queryKey: ["projects", projectId] }) calls refresh it too.
export const royaltiesKey = (projectId: string) => ["projects", projectId, "royalties"] as const;

export const useRoyalties = () => {
  const queryClient = useQueryClient();

  const refresh = (projectId: string) => {
    queryClient.invalidateQueries({ queryKey: royaltiesKey(projectId) });
    queryClient.invalidateQueries({ queryKey: ["projects", projectId] });
  };

  const useProjectRoyalties = (projectId: string) =>
    useQuery({
      queryKey: royaltiesKey(projectId),
      queryFn: () => royaltyService.getProjectSplits(projectId),
      enabled: !!projectId,
    });

  // The settings screen shows its own inline error, so no toast.
  const useUpdateRoyaltySplits = () =>
    useMutation({
      mutationFn: ({ projectId, splitsData }: { projectId: string; splitsData: UpdateRoyaltySplitInput[] }) =>
        royaltyService.updateProjectSplits(projectId, splitsData),
      onSuccess: (_data, { projectId }) => refresh(projectId),
      meta: { errorContext: "royalties.save", toast: false },
    });

  // Collaborator accepts / rejects their own split. Failures show as a toast.
  const useRespondToRoyaltySplit = () =>
    useMutation({
      mutationFn: ({
        projectId,
        decision,
        comment,
      }: {
        projectId: string;
        decision: "ACCEPT" | "REJECT";
        comment?: string;
      }) => royaltyService.respondToSplit(projectId, decision, comment),
      onSuccess: (_data, { projectId }) => refresh(projectId),
      meta: { errorContext: "royalties.respond" },
    });

  return { useProjectRoyalties, useUpdateRoyaltySplits, useRespondToRoyaltySplit };
};
