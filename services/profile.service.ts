import { proxyAxios } from "@/lib/axios";
import { PROXY_ENDPOINTS } from "@/constants/api-endpoints";
import authService from "@/services/auth.service";


export interface LinkPreview {
  url: string;
  title: string;
  description: string | null;
  image: string | null;
  siteName: string | null;
  fallback?: boolean;
}

/** Backend limit : at most this many portfolio links. */
export const MAX_PORTFOLIO_LINKS = 10;

/** Portfolio links live on the profile as a plain string[] of http(s) URLs. */
const sameLink = (a: string, b: string) =>
  a.trim().replace(/\/+$/, "").toLowerCase() === b.trim().replace(/\/+$/, "").toLowerCase();

const linkError = (code: "DUPLICATE_LINK" | "LINK_LIMIT") => {
  const err: any = new Error(code === "LINK_LIMIT" ? `You can add up to ${MAX_PORTFOLIO_LINKS} portfolio links.` : "That link is already in your portfolio.");
  err.code = code;
  return err;
};

export interface SharedProject {
  id: string;
  name: string;
  status?: string;
  completedAt?: string | null;
  /** When the project is COMPLETED, so a testimonial can be written */
  canLeaveTestimonial?: boolean;
}

const profileService = {
  /** Fetch the authenticated user's profile. */
  getCurrentProfile: async (): Promise<any> => {
    const data = await authService.getProfile();
    return data?.user || data?.data || data;
  },

  /**
   * Update profile info.
   */
  updateProfile: async (data: any): Promise<any> => {
    const response = await proxyAxios.put(PROXY_ENDPOINTS.PROFILE.UPDATE, data);
    return response.data?.data || response.data;
  },

  /**
   * Update account email.
   */
  updateEmail: async (data: { newEmail: string; currentPassword: string }): Promise<any> => {
    const response = await proxyAxios.patch(PROXY_ENDPOINTS.PROFILE.EMAIL, data);
    return response.data?.data || response.data;
  },

  /**
   * Add a backup email. Sends a verification token to the backup address.
   */
  addBackupEmail: async (backupEmail: string): Promise<any> => {
    const response = await proxyAxios.post(PROXY_ENDPOINTS.PROFILE.BACKUP_EMAIL, { backupEmail });
    return response.data?.data || response.data;
  },

  /**
   * Verify the backup email with the token sent to that address.
   */
  verifyBackupEmail: async (token: string): Promise<any> => {
    const response = await proxyAxios.post(PROXY_ENDPOINTS.PROFILE.BACKUP_EMAIL_VERIFY, { token });
    return response.data?.data || response.data;
  },

  /**
   * Remove the backup email.
   */
  removeBackupEmail: async (): Promise<any> => {
    const response = await proxyAxios.delete(PROXY_ENDPOINTS.PROFILE.BACKUP_EMAIL);
    return response.data?.data || response.data;
  },

  /**
   * Update or remove phone number.
   */
  updatePhone: async (phoneNumber: string | null): Promise<any> => {
    const response = await proxyAxios.patch(PROXY_ENDPOINTS.PROFILE.PHONE, { phoneNumber });
    return response.data?.data || response.data;
  },

  /**
   * Change user password.
   */
  changePassword: async (data: any): Promise<any> => {
    const response = await proxyAxios.patch(PROXY_ENDPOINTS.PROFILE.PASSWORD, data);
    return response.data?.data || response.data;
  },

  /**
   * Update profile avatar URL.
   */
  updateAvatar: async (avatarUrl: string): Promise<any> => {
    const response = await proxyAxios.patch(PROXY_ENDPOINTS.PROFILE.AVATAR, { avatarUrl });
    return response.data?.data || response.data;
  },

  /**
   * Upload profile avatar image file.
   */
  uploadAvatarFile: async (file: File): Promise<any> => {
    const formData = new FormData();
    formData.append("avatar", file);

    const response = await proxyAxios.post(PROXY_ENDPOINTS.PROFILE.AVATAR_UPLOAD, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data?.data || response.data;
  },

  /**
   * Get user profile completeness status.
   */
  getCompleteness: async (): Promise<any> => {
    const response = await proxyAxios.get(PROXY_ENDPOINTS.PROFILE.COMPLETENESS);
    return response.data?.data || response.data;
  },

  /**
   * Browse collaborators open to collaboration.
   */
  browseCollaborators: async (params: {
    skills?: string;
    genres?: string;
    q?: string;
  }): Promise<any[]> => {
    const response = await proxyAxios.get(PROXY_ENDPOINTS.PROFILE.BROWSE, { params });
    return response.data?.data || response.data || [];
  },

  /**
   * Get profile details by user ID.
   */
  getProfile: async (userId: string): Promise<any> => {
    const response = await proxyAxios.get(PROXY_ENDPOINTS.PROFILE.DETAIL(userId));
    return response.data?.data || response.data;
  },

  /**
    * Projects the signed-in user and `userId` are both active collaborators on
    */
   getSharedProjects: async (userId: string): Promise<SharedProject[]> => {
     const response = await proxyAxios.get(PROXY_ENDPOINTS.PROFILE.SHARED(userId));
     const data = response.data?.data ?? response.data;
     const list = Array.isArray(data) ? data : data?.projects ?? [];
     return list
       .filter((p: any) => p && p.id)
       .map((p: any) => ({
         id: String(p.id),
         name: p.name || p.title || "Untitled project",
         status: p.status,
         completedAt: p.completedAt ?? null,
         canLeaveTestimonial: typeof p.canLeaveTestimonial === "boolean" ? p.canLeaveTestimonial : /^complete/i.test(p.status || ""),
       }));
   },
 
   /**
    * Endorse one of the skills on the person's profile, backed by a project you're both active on.
    */
   endorseSkill: async (userId: string, data: { skill: string; projectId: string; content?: string }): Promise<any> => {
     const response = await proxyAxios.post(PROXY_ENDPOINTS.PROFILE.ENDORSE(userId), data);
     return response.data?.data || response.data;
   },

  /**
   * Get user portfolio.
   */
  getPortfolio: async (userId: string): Promise<any> => {
    const response = await proxyAxios.get(PROXY_ENDPOINTS.PROFILE.PORTFOLIO(userId));
    return response.data?.data || response.data;
  },

  /**
     * Add an external link to the user's portfolio. Links are stored as plain URLs in the profile's
     * `portfolioLinks` array, so this reads the latest list, appends, and saves it back.
     */
    addPortfolioLink: async (url: string): Promise<string[]> => {
      const current = await profileService.getCurrentProfile();
      const links: string[] = Array.isArray(current?.portfolioLinks) ? current.portfolioLinks : [];
      if (links.some((l) => sameLink(l, url))) throw linkError("DUPLICATE_LINK");
      if (links.length >= MAX_PORTFOLIO_LINKS) throw linkError("LINK_LIMIT");
      await profileService.updateProfile({ portfolioLinks: [...links, url] });
      return [...links, url];
    },
  
    /**
     * Remove a portfolio link.
     */
    removePortfolioLink: async (url: string): Promise<string[]> => {
        const current = await profileService.getCurrentProfile();
        const links: string[] = Array.isArray(current?.portfolioLinks) ? current.portfolioLinks : [];
        const next = links.filter((l) => l !== url);
        if (next.length === links.length) return links; // already gone
        await profileService.updateProfile({ portfolioLinks: next });
        return next;
  },

  /**
       * Social profile links (LinkedIn, Instagram, ...) live in the profile's `socialLinks` array.
       * Same read-modify-save approach as portfolio links; the backend replaces the whole array.
       */
      addSocialLink: async (url: string): Promise<string[]> => {
        const current = await profileService.getCurrentProfile();
        const links: string[] = Array.isArray(current?.socialLinks) ? current.socialLinks : [];
        if (links.some((l) => sameLink(l, url))) throw linkError("DUPLICATE_LINK");
        if (links.length >= MAX_PORTFOLIO_LINKS) throw linkError("LINK_LIMIT");
        await profileService.updateProfile({ socialLinks: [...links, url] });
        return [...links, url];
      },
  
      removeSocialLink: async (url: string): Promise<string[]> => {
        const current = await profileService.getCurrentProfile();
        const links: string[] = Array.isArray(current?.socialLinks) ? current.socialLinks : [];
        const next = links.filter((l) => l !== url);
        if (next.length === links.length) return links; // already gone
        await profileService.updateProfile({ socialLinks: next });
        return next;
      },
  
    /**
     * Read a page's title / description / image through Next.js route
     * (the browser can't fetch other sites directly). Rejects with an Error whose `code` is
     * invalid_url | blocked | rate_limited | unreachable | forbidden.
     */
    fetchLinkPreview: async (url: string): Promise<LinkPreview> => {
      const res = await fetch(`/api/link-preview?url=${encodeURIComponent(url)}`, { credentials: "same-origin" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const err: any = new Error(body?.error || "unreachable");
        err.code = body?.error || (res.status === 403 ? "forbidden" : res.status === 429 ? "rate_limited" : "unreachable");
        throw err;
      }
      return res.json();
    },

  /**
   * Update portfolio entry for a project.
   */
  updatePortfolioEntry: async (projectId: string, data: any): Promise<any> => {
    const response = await proxyAxios.put(PROXY_ENDPOINTS.PROFILE.UPDATE_PORTFOLIO(projectId), data);
    return response.data?.data || response.data;
  },

  /**
   * Add a project-specific collaborator endorsement.
   */
  addProjectEndorsement: async (projectId: string, data: any): Promise<any> => {
    const response = await proxyAxios.post(
      PROXY_ENDPOINTS.PROFILE.PROJECT_ENDORSEMENT(projectId),
      data
    );
    return response.data?.data || response.data;
  },

  /**
     * The endorser edits their own endorsement. Skill and project can't change.
     * Testimonial: content 20-600 (rating 1-5 or null to clear). Skill endorsement: content note up to 600 or null.
     */
    updateEndorsement: async (endorsementId: string, data: { content?: string | null; rating?: number | null }): Promise<any> => {
      const response = await proxyAxios.patch(PROXY_ENDPOINTS.PROFILE.ENDORSEMENT(endorsementId), data);
      return response.data?.data || response.data;
    },
  
    /** 
     * The endorser withdraws their own endorsement. 
     */
    deleteEndorsement: async (endorsementId: string): Promise<any> => {
      const response = await proxyAxios.delete(PROXY_ENDPOINTS.PROFILE.ENDORSEMENT(endorsementId));
      return response.data?.data || response.data;
    },
  
    /**
     * The recipient hides / shows an endorsement on their public profile.
     */
    setEndorsementVisibility: async (endorsementId: string, hidden: boolean): Promise<any> => {
      const response = await proxyAxios.patch(PROXY_ENDPOINTS.PROFILE.ENDORSEMENT_VISIBILITY(endorsementId), { hidden });
      return response.data?.data || response.data;
    },
};

export default profileService;
