import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import profileService from "@/services/profile.service";


export const useProfile = () => {
  const queryClient = useQueryClient();

  const useCurrentProfile = () =>
    useQuery({
      queryKey: ["auth", "profile"],
      queryFn: () => profileService.getCurrentProfile(),
    });

  // Fetch single user profile
  const useUserProfile = (userId: string) =>
    useQuery({
      queryKey: ["profile", userId],
      queryFn: () => profileService.getProfile(userId),
      enabled: !!userId,
    });

  // Update profile
  const useUpdateProfile = (userId: string) =>
    useMutation({
      mutationFn: (data: any) => profileService.updateProfile(data),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["profile", userId] });
        queryClient.invalidateQueries({ queryKey: ["auth", "profile"] });
      },
      meta: { errorContext: "profile.update" },
    });

  // Update email
  const useUpdateEmail = () =>
    useMutation({
      mutationFn: (data: { newEmail: string; currentPassword: string }) =>
        profileService.updateEmail(data),
      meta: { errorContext: "profile.updateEmail" },
    });

  // Add backup email (sends verification token)
  const useAddBackupEmail = () =>
    useMutation({
      mutationFn: (backupEmail: string) => profileService.addBackupEmail(backupEmail),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["auth", "profile"] });
      },
      meta: { errorContext: "profile.backupEmail", toast: false },
    });

  // Verify backup email with token
  const useVerifyBackupEmail = () =>
    useMutation({
      mutationFn: (token: string) => profileService.verifyBackupEmail(token),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["auth", "profile"] });
      },
      meta: { errorContext: "profile.backupEmail", toast: false },
    });

  // Remove backup email
  const useRemoveBackupEmail = () =>
    useMutation({
      mutationFn: () => profileService.removeBackupEmail(),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["auth", "profile"] });
      },
      meta: { errorContext: "profile.backupEmail", toast: false },
    });

  // Update avatar URL or file upload
  const useUpdateAvatar = (userId: string) =>
    useMutation({
      mutationFn: (avatarInput: File | string) => {
        if (typeof avatarInput === "string") {
          return profileService.updateAvatar(avatarInput);
        }
        return profileService.uploadAvatarFile(avatarInput);
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["profile", userId] });
        queryClient.invalidateQueries({ queryKey: ["auth", "profile"] });
        queryClient.invalidateQueries({ queryKey: ["subscriptions", "me"] });
      },
      meta: { errorContext: "profile.avatar" },
    });

  // Fetch completeness metrics
  const useCompleteness = () =>
    useQuery({
      queryKey: ["profile", "completeness"],
      queryFn: () => profileService.getCompleteness(),
    });

  // Browse collaborators
  const useBrowseCollaborators = (filters: { skills?: string; genres?: string; q?: string }) =>
    useQuery({
      queryKey: ["profile", "browse", filters],
      queryFn: () => profileService.browseCollaborators(filters),
    });

  // Get portfolio
  const usePortfolio = (userId: string) =>
    useQuery({
      queryKey: ["profile", "portfolio", userId],
      queryFn: () => profileService.getPortfolio(userId),
      enabled: !!userId,
    });

  // Update portfolio entry
  const useUpdatePortfolioEntry = (userId: string, projectId: string) =>
    useMutation({
      mutationFn: (data: any) => profileService.updatePortfolioEntry(projectId, data),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["profile", "portfolio", userId] });
      },
      meta: { errorContext: "profile.portfolio" },
    });

  // Projects you and this person both worked on (the verification list for endorsing / testimonials)
    const useSharedProjects = (userId: string, enabled = true) =>
      useQuery({
        queryKey: ["profile", "shared-projects", userId],
        queryFn: () => profileService.getSharedProjects(userId),
        enabled: !!userId && enabled,
        retry: false,
      });
  
    // Skill endorsement. The modal shows its own error, so no toast.
    const useEndorseSkill = (userId: string) =>
      useMutation({
        mutationFn: (data: { skill: string; projectId: string; content?: string }) => profileService.endorseSkill(userId, data),
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["profile", userId] });
        },
        meta: { errorContext: "profile.endorse", toast: false },
      });
  
    // Testimonial for a completed project.
    const useWriteTestimonial = (userId: string) =>
      useMutation({
        mutationFn: ({ projectId, ...data }: { projectId: string; rating?: number | null; content: string }) =>
          profileService.addProjectEndorsement(projectId, { ...data, recipientId: userId }),
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["profile", userId] });
          queryClient.invalidateQueries({ queryKey: ["profile", "shared-projects", userId] });
        },
        meta: { errorContext: "profile.testimonial", toast: false },
      });

    // Managing endorsements. After any of these the profile and the shared-projects list change
    // (a withdrawn testimonial lets you write another one for that project).
     const refreshEndorsements = (userId: string) => {
        queryClient.invalidateQueries({ queryKey: ["profile", userId] });
        queryClient.invalidateQueries({ queryKey: ["profile", "shared-projects", userId] });
      };
    
    // The edit modal shows its own error, so no toast.
    const useUpdateEndorsement = (userId: string) =>
        useMutation({
          mutationFn: ({ id, ...data }: { id: string; content?: string | null; rating?: number | null }) =>
            profileService.updateEndorsement(id, data),
          onSuccess: () => refreshEndorsements(userId),
          meta: { errorContext: "profile.endorsementManage", toast: false },
        });
    
    // Withdraw / hide report failures with the global toast.
     const useWithdrawEndorsement = (userId: string) =>
        useMutation({
          mutationFn: (id: string) => profileService.deleteEndorsement(id),
          onSuccess: () => refreshEndorsements(userId),
          meta: { errorContext: "profile.endorsementManage" },
        });
    
    const useSetEndorsementVisibility = (userId: string) =>
      useMutation({
        mutationFn: ({ id, hidden }: { id: string; hidden: boolean }) => profileService.setEndorsementVisibility(id, hidden),
          onSuccess: () => refreshEndorsements(userId),
          meta: { errorContext: "profile.endorsementManage" },
    });
    
     // Portfolio links (external work), stored as plain URLs on the profile. 
    const refreshOwnLinks = (userId: string) => {
      queryClient.invalidateQueries({ queryKey: ["auth", "profile"] });
      queryClient.invalidateQueries({ queryKey: ["profile", userId] });
    };

    const useAddPortfolioLink = (userId: string) =>
      useMutation({
        mutationFn: (data: Parameters<typeof profileService.addPortfolioLink>[0]) => profileService.addPortfolioLink(data),
        onSuccess: () => refreshOwnLinks(userId),
        meta: { errorContext: "profile.portfolioLink", toast: false },
    });
  
    const useRemovePortfolioLink = (userId: string) =>
      useMutation({
        mutationFn: (linkId: string) => profileService.removePortfolioLink(linkId),
        onSuccess: () => refreshOwnLinks(userId),
        meta: { errorContext: "profile.portfolioLink" },
      });

    // Social profile links (LinkedIn, Instagram, ...). The page shows its own errors, so no toast.
    const useAddSocialLink = (userId: string) =>
      useMutation({
      mutationFn: (url: string) => profileService.addSocialLink(url),
      onSuccess: () => refreshOwnLinks(userId),
         meta: { errorContext: "profile.update", toast: false },
    });
   
    const useRemoveSocialLink = (userId: string) =>
      useMutation({
      mutationFn: (url: string) => profileService.removeSocialLink(url),
      onSuccess: () => refreshOwnLinks(userId),
        meta: { errorContext: "profile.update", toast: false },
    });

    // Title / image / site name of a link, read by our own server route. Cached for an hour; a link
      // that can't be previewed just shows its domain, so failures are silent (no toast, no retries).
      const useLinkPreview = (url: string) =>
        useQuery({
          queryKey: ["link-preview", url],
          queryFn: () => profileService.fetchLinkPreview(url),
          enabled: !!url,
          staleTime: 60 * 60 * 1000,
          gcTime: 2 * 60 * 60 * 1000,
          retry: false,
        });

  return {
    useCurrentProfile,
    useUserProfile,
    useUpdateProfile,
    useUpdateEmail,
    useAddBackupEmail,
    useVerifyBackupEmail,
    useRemoveBackupEmail,
    useUpdateAvatar,
    useCompleteness,
    useBrowseCollaborators,
    usePortfolio,
    useUpdatePortfolioEntry,
    useAddPortfolioLink,
    useRemovePortfolioLink,
    useAddSocialLink,
    useRemoveSocialLink,
    useSharedProjects,
    useEndorseSkill,
    useWriteTestimonial,
    useUpdateEndorsement,
    useWithdrawEndorsement,
    useSetEndorsementVisibility,
    useLinkPreview,
  };
};
