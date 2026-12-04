import { useMutation, useQueryClient } from "@tanstack/react-query";
import projectCompletionService from "@/services/project-completion.service";

export const useCompleteProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (projectId: string) => projectCompletionService.complete(projectId),
    onSuccess: () => {
      // project lists/detail, and the "Projects Completed" number + portfolio on profiles
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["project"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["portfolio"] });
    },
    meta: { errorContext: "projects.complete" },
  });
};
