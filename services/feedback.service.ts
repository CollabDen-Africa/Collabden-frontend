import { proxyAxios } from "@/lib/axios";
import { PROXY_ENDPOINTS } from "@/constants/api-endpoints";

export type FeedbackCategory = "GENERAL" | "BUG" | "USABILITY" | "PAYMENTS" | "OTHER";
export type FeedbackStatus = "NEW" | "REVIEWED" | "CLOSED";
export type FeatureRequestStatus =
  | "OPEN"
  | "UNDER_REVIEW"
  | "PLANNED"
  | "IN_PROGRESS"
  | "DONE"
  | "DECLINED";

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface FeedbackItem {
  id: string;
  subject: string;
  message: string;
  rating?: number | null;
  category: FeedbackCategory;
  status: FeedbackStatus;
  createdAt: string;
  updatedAt: string;
}

export interface FeatureRequest {
  id: string;
  userId: string;
  title: string;
  description: string;
  status: FeatureRequestStatus;
  voteCount: number;
  adminNote?: string | null;
  author?: {
    id: string;
    displayName?: string | null;
    displayNameMode?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    avatarUrl?: string | null;
    role?: string | null;
  } | null;
  hasVoted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FeatureRequestQuery {
  sort?: "top" | "new";
  status?: string; // comma list
  q?: string;
  mine?: boolean;
  page?: number;
  limit?: number;
}

const unwrap = (res: any) => res.data?.data ?? res.data;

const feedbackService = {
  submitFeedback: async (data: {
    subject: string;
    message: string;
    rating?: number;
    category?: FeedbackCategory;
  }): Promise<{ message: string; feedback: FeedbackItem }> => {
    const res = await proxyAxios.post(PROXY_ENDPOINTS.FEEDBACK.SUBMIT, data);
    return unwrap(res);
  },

  getMyFeedback: async (page = 1, limit = 10): Promise<{ feedback: FeedbackItem[]; pagination: Pagination }> => {
    const res = await proxyAxios.get(PROXY_ENDPOINTS.FEEDBACK.MINE, { params: { page, limit } });
    return unwrap(res);
  },

  listFeatureRequests: async (
    params: FeatureRequestQuery
  ): Promise<{ featureRequests: FeatureRequest[]; pagination: Pagination }> => {
    const clean: Record<string, any> = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v === undefined || v === null || v === "" || v === false) return;
      clean[k] = v;
    });
    const res = await proxyAxios.get(PROXY_ENDPOINTS.FEATURE_REQUESTS.LIST, { params: clean });
    return unwrap(res);
  },

  createFeatureRequest: async (data: { title: string; description: string }): Promise<FeatureRequest> => {
    const res = await proxyAxios.post(PROXY_ENDPOINTS.FEATURE_REQUESTS.LIST, data);
    const d = unwrap(res);
    return d.featureRequest ?? d;
  },

  vote: async (id: string): Promise<{ voteCount: number; hasVoted: boolean }> => {
    const res = await proxyAxios.post(PROXY_ENDPOINTS.FEATURE_REQUESTS.VOTE(id));
    return unwrap(res);
  },

  unvote: async (id: string): Promise<{ voteCount: number; hasVoted: boolean }> => {
    const res = await proxyAxios.delete(PROXY_ENDPOINTS.FEATURE_REQUESTS.VOTE(id));
    return unwrap(res);
  },
};

export default feedbackService;
