import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import agreementService from '@/services/agreement.service';
import { handleApiError } from '@/lib/error-handler';

export const useAgreements = (projectId: string) => {
  const queryClient = useQueryClient();

  const refreshAgreements = () => {
    queryClient.invalidateQueries({ queryKey: ['projects', projectId, 'agreements'] });
    // Refresh the dashboard agreements
    queryClient.invalidateQueries({ queryKey: ['user', 'agreements'] });
  };

  // Signing and cancelling change what royalty edits are allowed, so refresh those too.
  const refreshAgreementsAndRoyalties = () => {
    refreshAgreements();
    queryClient.invalidateQueries({ queryKey: ['projects', projectId, 'royalties'] });
  };

  // Fetch all agreements for the project
  const useProjectAgreements = () => useQuery({
    queryKey: ['projects', projectId, 'agreements'],
    queryFn: () => agreementService.getAgreements(projectId),
    enabled: !!projectId,
  });

  // Upload draft agreement (PDF)
  const useUploadAgreement = () => useMutation({
    mutationFn: (formData: FormData) => agreementService.uploadDraft(projectId, formData),
    onSuccess: refreshAgreements,
    onError: (error) => handleApiError(error),
  });
  
  // Edit or replace draft agreement (PDF/fields)
  const useUpdateAgreement = (agreementId: string) => useMutation({
    mutationFn: (formData: FormData) => agreementService.update(projectId, agreementId, formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects', projectId, 'agreements'] });
    },
    onError: (error) => handleApiError(error),
  });

   // Update status manually (e.g. DRAFT to PENDING_SIGNATURE)
  const useUpdateAgreementStatus = (agreementId: string) => useMutation({
    mutationFn: (status: "PENDING_SIGNATURE" | "SIGNED") =>
      agreementService.updateStatus(projectId, agreementId, status),
    onSuccess: refreshAgreements,
    onError: (error) => handleApiError(error),
  });

  // Upload signed copy manually
  const useUploadSignedCopy = (agreementId: string) => useMutation({
    mutationFn: (formData: FormData) => agreementService.uploadSignedCopy(projectId, agreementId, formData),
    onSuccess: refreshAgreementsAndRoyalties,
    meta: { errorContext: "agreements.sign" },
  });

  // Owner only: cancelled / expired agreements and unsigned drafts
  const useDeleteAgreement = (agreementId: string) => useMutation({
    mutationFn: () => agreementService.deleteAgreement(projectId, agreementId),
    onSuccess: refreshAgreements,
    meta: { errorContext: "agreements.delete" },
  });

  // Electronically sign inside platform
  const useEsignAgreement = (agreementId: string, legalName?: string) => useMutation({
    mutationFn: (intentToSign: boolean) => agreementService.esign(projectId, agreementId, intentToSign, legalName),
    onSuccess: refreshAgreementsAndRoyalties,
    meta: { errorContext: "agreements.sign" },
  });

  // Request mutual cancellation
  const useRequestCancellation = () => useMutation({
    mutationFn: ({ agreementId, reason }: { agreementId: string; reason?: string }) =>
      agreementService.requestCancellation(projectId, agreementId, reason),
    onSuccess: refreshAgreementsAndRoyalties,
    meta: { errorContext: "agreements.requestCancel" },
  });

  // Approve or decline a pending cancellation request
  const useRespondToCancellation = () => useMutation({
    mutationFn: ({ agreementId, decision }: { agreementId: string; decision: "APPROVE" | "DECLINE" }) =>
      agreementService.respondToCancellation(projectId, agreementId, decision),
    onSuccess: refreshAgreementsAndRoyalties,
    meta: { errorContext: "agreements.respondCancel" },
  });

  return {
    useProjectAgreements,
    useUploadAgreement,
    useUpdateAgreement,
    useUpdateAgreementStatus,
    useUploadSignedCopy,
    useDeleteAgreement,
    useEsignAgreement,
    useRequestCancellation,
    useRespondToCancellation,
  };
};

// To fetch agreements across all projects for the dashboard agreements page
export const useUserAgreements = () => {
  return useQuery({
    queryKey: ['user', 'agreements'],
    queryFn: () => agreementService.getUserAgreements(),
  });
};
