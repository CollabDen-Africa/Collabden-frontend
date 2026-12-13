import { proxyAxios } from "@/lib/axios";

/** GET /config: public limits and marketplace settings (no auth). */
export interface PublicConfig {
  currency: string;
  escrow: { minAmount: number; reviewPeriodDays: { min: number; max: number; default: number } };
  marketplace: {
    enabled: boolean;
    minimumProjectBudget: number;
    requireProjectBudget: boolean;
    requireProjectDeadline: boolean;
    allowFixedPriceProjects: boolean;
    allowHourlyProjects: boolean;
    searchEnabled: boolean;
    skillSearchEnabled: boolean;
    locationSearchEnabled: boolean;
    showCollaboratorRatings: boolean;
    showCollaboratorReviews: boolean;
    resultsPerPage: number;
  };
}

/** Used while /config loads or if it fails: same values the backend ships with. */
export const DEFAULT_PUBLIC_CONFIG: PublicConfig = {
  currency: "NGN",
  escrow: { minAmount: 1000, reviewPeriodDays: { min: 1, max: 30, default: 7 } },
  marketplace: {
    enabled: true,
    minimumProjectBudget: 0,
    requireProjectBudget: false,
    requireProjectDeadline: false,
    allowFixedPriceProjects: true,
    allowHourlyProjects: true,
    searchEnabled: true,
    skillSearchEnabled: true,
    locationSearchEnabled: true,
    showCollaboratorRatings: true,
    showCollaboratorReviews: true,
    resultsPerPage: 20,
  },
};

const configService = {
  get: async (): Promise<PublicConfig> => {
    const res = await proxyAxios.get("/config");
    const body = res.data?.data ?? res.data;
    return {
      ...DEFAULT_PUBLIC_CONFIG,
      ...body,
      escrow: { ...DEFAULT_PUBLIC_CONFIG.escrow, ...(body?.escrow ?? {}) },
      marketplace: { ...DEFAULT_PUBLIC_CONFIG.marketplace, ...(body?.marketplace ?? {}) },
    };
  },
};

export default configService;
