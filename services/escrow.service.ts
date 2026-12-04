import { proxyAxios } from "@/lib/axios";
import { PROXY_ENDPOINTS } from "@/constants/api-endpoints";
import type { SubmitEvidencePayload } from "@/types/dispute.types";
import type { Escrow, EscrowMilestone, EscrowAllocation, ConfigureEscrowPayload, SubmitMilestonePayload } from "@/types/api.types";

const escrowService = {
  /**
   * Get personal escrow payments received.
   */
  getPersonalEscrowPayments: async (page = 1, limit = 20): Promise<any> => {
    const response = await proxyAxios.get(PROXY_ENDPOINTS.ESCROW.MY_PAYMENTS, {
      params: { page, limit },
    });
    return response.data?.data || response.data;
  },

  /**
   * Admin: resolve an escrow dispute (PATCH, admin only).
   */
  resolveDispute: async (
    milestoneId: string,
    payload: { resolution: "APPROVE_RELEASE" | "REJECT"; adminComment: string }
  ): Promise<any> => {
    const response = await proxyAxios.patch(PROXY_ENDPOINTS.ESCROW.DISPUTES_RESOLVE(milestoneId), payload);
    return response.data?.data || response.data;
  },

  /**
   * Configure escrow payment structure for a project.
   */
  configureEscrow: async (projectId: string, payload: ConfigureEscrowPayload): Promise<Escrow> => {
    const response = await proxyAxios.post(PROXY_ENDPOINTS.ESCROW.CONFIGURE(projectId), payload);
    return response.data?.data || response.data;
  },

  /**
   * Get escrow details for a project.
   */
  getProjectEscrow: async (projectId: string): Promise<Escrow & { milestones: EscrowMilestone[]; allocations: EscrowAllocation[] }> => {
    const response = await proxyAxios.get(PROXY_ENDPOINTS.ESCROW.DETAIL(projectId));
    return response.data?.data || response.data;
  },

  /**
   * Get escrow status dashboard.
   */
  getEscrowStatus: async (projectId: string): Promise<any> => {
    const response = await proxyAxios.get(PROXY_ENDPOINTS.ESCROW.STATUS(projectId));
    return response.data?.data || response.data;
  },

  /**
   * Approve, request changes, or reject escrow proposal as a collaborator.
   */
  approveEscrowProposal: async (projectId: string, status: "APPROVED" | "CHANGES_REQUESTED" | "REJECTED", comment?: string): Promise<EscrowAllocation> => {
    const response = await proxyAxios.patch(PROXY_ENDPOINTS.ESCROW.APPROVE_PROPOSAL(projectId), {
      status,
      comment,
    });
    return response.data?.data || response.data;
  },

  /**
   * Fund the escrow from the project owner's wallet.
   */
  fundEscrow: async (projectId: string): Promise<Escrow> => {
    const response = await proxyAxios.post(PROXY_ENDPOINTS.ESCROW.FUND(projectId));
    return response.data?.data || response.data;
  },

  /**
   * Get escrow payment history for a project.
   */
  getPaymentHistory: async (projectId: string): Promise<any> => {
    const response = await proxyAxios.get(PROXY_ENDPOINTS.ESCROW.PAYMENT_HISTORY(projectId));
    return response.data?.data || response.data;
  },

  /**
   * Get milestone details.
   */
  getMilestoneDetails: async (projectId: string, milestoneId: string): Promise<EscrowMilestone> => {
    const response = await proxyAxios.get(PROXY_ENDPOINTS.ESCROW.MILESTONE_DETAIL(projectId, milestoneId));
    return response.data?.data || response.data;
  },

  /**
   * Submit milestone evidence.
   */
  submitMilestoneEvidence: async (projectId: string, milestoneId: string, payload: SubmitEvidencePayload): Promise<EscrowMilestone> => {
    const response = await proxyAxios.post(PROXY_ENDPOINTS.ESCROW.MILESTONE_SUBMIT(projectId, milestoneId), payload);
    return response.data?.data || response.data;
  },

  /**
   * Approve a milestone and release payment.
   */
  approveMilestone: async (projectId: string, milestoneId: string): Promise<any> => {
    const response = await proxyAxios.patch(PROXY_ENDPOINTS.ESCROW.MILESTONE_APPROVE(projectId, milestoneId));
    return response.data?.data || response.data;
  },

  /**
   * Raise a dispute on a milestone.
   */
  raiseMilestoneDispute: async (projectId: string, milestoneId: string, reason: string): Promise<any> => {
    const response = await proxyAxios.post(PROXY_ENDPOINTS.ESCROW.MILESTONE_DISPUTE(projectId, milestoneId), {
      reason,
    });
    return response.data?.data || response.data;
  },

  remindCollaborator: async (projectId: string, userId: string): Promise<any> => {
    const response = await proxyAxios.post(`/projects/${projectId}/escrow/collaborators/${userId}/remind`);
    return response.data?.data || response.data;
    },
  
  removeCollaborator: async (projectId: string, userId: string): Promise<any> => {
    const response = await proxyAxios.delete(`/projects/${projectId}/escrow/collaborators/${userId}`);
    return response.data?.data || response.data;
    },
  
  updateEscrowTerms: async (projectId: string, payload: ConfigureEscrowPayload): Promise<Escrow> => {
    const response = await proxyAxios.put(`/projects/${projectId}/escrow`, payload);
    return response.data?.data || response.data;
    },
};

export default escrowService;
