import { useMutation, useQueryClient } from "@tanstack/react-query";
import milestoneDueDateService from "@/services/milestone-due-date.service";

export const useMoveMilestoneDueDate = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, milestoneId, dueDate }: { projectId: string; milestoneId: string; dueDate: string }) =>
      milestoneDueDateService.move(projectId, milestoneId, dueDate),
    onSuccess: (_data, { projectId }) => {
      queryClient.invalidateQueries({ queryKey: ["escrow", "project", projectId] });
      queryClient.invalidateQueries({ queryKey: ["escrow", "project", projectId, "status"] });
    },
    // the page shows the error next to the date picker
    meta: { toast: false },
  });
};
