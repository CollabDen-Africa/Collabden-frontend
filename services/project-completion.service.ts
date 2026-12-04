import { proxyAxios } from "@/lib/axios";
import { PROXY_ENDPOINTS } from "@/constants/api-endpoints";

const projectCompletionService = {
  /** PATCH /projects/:id/complete  (owner only) -> { project } */
  complete: async (projectId: string) => {
    const res = await proxyAxios.patch(PROXY_ENDPOINTS.PROJECTS.COMPLETE(projectId));
    return res.data?.project ?? res.data;
  },
};

export default projectCompletionService;
