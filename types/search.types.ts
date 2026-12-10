export type SearchType = "projects" | "collaborators" | "agreements" | "tasks" | "files";

export const SEARCH_TYPES: SearchType[] = ["projects", "collaborators", "agreements", "tasks", "files"];

export interface SearchProjectRef {
  id: string;
  name: string;
}

export interface ProjectHit {
  id: string;
  name: string;
  description?: string | null;
  genre?: string | null;
  status?: string | null;
  coverImageUrl?: string | null;
  ownerId: string;
  updatedAt: string;
}

export interface CollaboratorHit {
  id: string;
  displayName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
  role?: string | null;
}

export interface AgreementHit {
  id: string;
  title: string;
  status: string;
  projectId: string;
  project?: SearchProjectRef | null;
  updatedAt: string;
}

export interface TaskHit {
  id: string;
  title: string;
  status?: string | null;
  priority?: string | null;
  dueDate?: string | null;
  projectId: string;
  project?: SearchProjectRef | null;
  updatedAt: string;
}

export interface FileHit {
  id: string;
  name: string;
  type?: string | null;
  size?: number | null;
  projectId: string;
  project?: SearchProjectRef | null;
  updatedAt: string;
}

export interface SearchGroup<T> {
  items: T[];
  hasMore: boolean;
}

/** GET /dashboard/search -> only the requested groups are present */
export interface DashboardSearchResponse {
  query: string;
  results: {
    projects?: SearchGroup<ProjectHit>;
    collaborators?: SearchGroup<CollaboratorHit>;
    agreements?: SearchGroup<AgreementHit>;
    tasks?: SearchGroup<TaskHit>;
    files?: SearchGroup<FileHit>;
  };
}

export interface DashboardSearchParams {
  q: string;
  types?: SearchType[];
  limit?: number;
}
