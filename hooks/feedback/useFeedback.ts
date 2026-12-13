import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import feedbackService, {
  type FeatureRequest,
  type FeatureRequestQuery,
} from "@/services/feedback.service";

export const useFeedback = () => {
  const queryClient = useQueryClient();

  const useSubmitFeedback = () =>
    useMutation({
      mutationFn: feedbackService.submitFeedback,
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["feedback", "mine"] });
      },
    });

  const useMyFeedback = (page = 1, enabled = true) =>
    useQuery({
      queryKey: ["feedback", "mine", page],
      queryFn: () => feedbackService.getMyFeedback(page),
      enabled,
      placeholderData: keepPreviousData,
    });

  const useFeatureRequests = (params: FeatureRequestQuery) =>
    useQuery({
      queryKey: ["featureRequests", "list", params],
      queryFn: () => feedbackService.listFeatureRequests(params),
      placeholderData: keepPreviousData,
    });

  const useCreateFeatureRequest = () =>
    useMutation({
      mutationFn: feedbackService.createFeatureRequest,
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["featureRequests"] });
      },
    });

  /** Vote or remove your vote. Patches every cached list with the server's count. */
  const useToggleVote = () =>
    useMutation({
      mutationFn: ({ id, vote }: { id: string; vote: boolean }) =>
        vote ? feedbackService.vote(id) : feedbackService.unvote(id),
      onSuccess: (result, { id }) => {
        queryClient.setQueriesData({ queryKey: ["featureRequests", "list"] }, (old: any) => {
          if (!old?.featureRequests) return old;
          return {
            ...old,
            featureRequests: old.featureRequests.map((f: FeatureRequest) =>
              f.id === id ? { ...f, voteCount: result.voteCount, hasVoted: result.hasVoted } : f
            ),
          };
        });
      },
    });

  return {
    useSubmitFeedback,
    useMyFeedback,
    useFeatureRequests,
    useCreateFeatureRequest,
    useToggleVote,
  };
};
