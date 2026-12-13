import { keepPreviousData, useQuery } from "@tanstack/react-query";
import collaboratorDirectoryService, { type DirectoryQuery } from "@/services/collaborator-directory.service";

/** One page of the collaborator directory, filtered and sorted on the server. */
export const useCollaboratorDirectory = (query: DirectoryQuery) =>
  useQuery({
    queryKey: ["collaborators", "directory", query],
    queryFn: () => collaboratorDirectoryService.getPage(query),
    placeholderData: keepPreviousData,
    meta: { errorContext: "collaborators.search", toast: false },
  });
