import { proxyAxios } from "@/lib/axios";

/**
 * PATCH /projects/:projectId/escrow/milestones/:milestoneId/due-date  (owner only)
 * Allowed while the milestone is PENDING or IN_PROGRESS on a funded escrow; collaborators on the milestone are notified.
 */
const milestoneDueDateService = {
  move: async (projectId: string, milestoneId: string, dueDate: string): Promise<any> => {
    const response = await proxyAxios.patch(`/projects/${projectId}/escrow/milestones/${milestoneId}/due-date`, { dueDate });
    return response.data?.data || response.data;
  },
};

export default milestoneDueDateService;
