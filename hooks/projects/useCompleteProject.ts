import { useMutation, useQueryClient } from "@tanstack/react-query";
import projectCompletionService from "@/services/project-completion.service";

export const useCompleteProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (projectId: string) => projectCompletionService.complete(projectId),
    onSuccess: (_data, projectId) => {
      // project lists/detail, and the "Projects Completed" number + portfolio on profiles
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["projects", projectId] });
      queryClient.invalidateQueries({ queryKey: ["project"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["portfolio"] });
      // the backend also notifies collaborators and closes the escrow side
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["escrow"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    meta: { errorContext: "projects.complete", toast: false },
  });
};
