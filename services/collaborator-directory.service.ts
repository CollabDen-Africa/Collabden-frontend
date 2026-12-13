import { proxyAxios } from "@/lib/axios";
import { PROXY_ENDPOINTS } from "@/constants/api-endpoints";
import type { MarketplaceCollaborator } from "@/types/api.types";

/** Card fields returned by GET /user/collaborators. */
export type DirectoryCollaborator = MarketplaceCollaborator & {
  identityVerified?: boolean;
  primaryRoles?: string[];
  role?: string | null;
  specializations?: string[];
  averageRating?: number | null;
  testimonialCount?: number | null;
  endorsementCount?: number | null;
  projectCount?: number;
  lastActiveAt?: string | null;
};

export interface DirectoryQuery {
  name?: string;
  role?: string;
  skills?: string;
  genres?: string;
  verified?: string;
  minRating?: number;
  activeWithinDays?: number;
  openToCollaborate?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export interface DirectoryPage {
  collaborators: DirectoryCollaborator[];
  meta: { total: number; page: number; limit: number; totalPages: number; sort?: string };
}

const clean = (q: DirectoryQuery) =>
  Object.fromEntries(Object.entries(q).filter(([, v]) => v !== undefined && v !== ""));

const collaboratorDirectoryService = {
  /** Always sends page/limit, so the API answers with { collaborators, meta }. */
  getPage: async (query: DirectoryQuery): Promise<DirectoryPage> => {
    const res = await proxyAxios.get(PROXY_ENDPOINTS.COLLABORATORS.LIST, {
      params: clean({ page: 1, limit: 12, ...query }),
    });
    const body = res.data?.data ?? res.data;
    if (Array.isArray(body)) {
      // Older backend: plain array of everything
      return {
        collaborators: body,
        meta: { total: body.length, page: 1, limit: body.length || 1, totalPages: 1 },
      };
    }
    return {
      collaborators: body?.collaborators ?? [],
      meta: body?.meta ?? { total: body?.collaborators?.length ?? 0, page: 1, limit: 12, totalPages: 1 },
    };
  },
};

export default collaboratorDirectoryService;
