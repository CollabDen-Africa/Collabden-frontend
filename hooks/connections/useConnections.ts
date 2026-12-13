import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import connectionService from '@/services/connection.service';
import type {
  ConnectionRequestPayload,
  RespondConnectionPayload,
  GetConnectionsParams,
} from '@/types/api.types';

export const useConnections = () => {
  const queryClient = useQueryClient();

  // 1. Query to fetch all accepted user connections (optionally filtered by projectId)
  const useUserConnections = (params?: GetConnectionsParams) => useQuery({
    queryKey: ['connections', 'list', params],
    queryFn: () => connectionService.getConnections(params),
    meta: { errorContext: 'connections.load' },
  });

  // 2. Query to fetch all pending connection requests
  const usePendingRequests = () => useQuery({
    queryKey: ['connections', 'pending'],
    queryFn: () => connectionService.getPendingRequests(),
  });

  // 3. Mutation to send a connection request
  const useSendConnectionRequest = () => useMutation({
    mutationFn: (data: ConnectionRequestPayload) => connectionService.sendRequest(data),
    onSuccess: () => {
      // Invalidate both to refresh state immediately
      queryClient.invalidateQueries({ queryKey: ['connections', 'pending'] });
      queryClient.invalidateQueries({ queryKey: ['connections', 'list'] });
      queryClient.invalidateQueries({ queryKey: ['collaborators'] });
    },
    meta: { errorContext: 'connections.send', toast: false },
  });

  // 4. Mutation to respond (Accept/Reject) to a connection request
  const useRespondToConnectionRequest = () => useMutation({
    mutationFn: ({ id, data }: { id: string; data: RespondConnectionPayload }) =>
      connectionService.respondToRequest(id, data),
    onSuccess: () => {
      // Invalidate both lists so accepted connections and pending ones refresh automatically
      queryClient.invalidateQueries({ queryKey: ['connections', 'list'] });
      queryClient.invalidateQueries({ queryKey: ['connections', 'pending'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['collaborators'] });
    },
    meta: { errorContext: 'connections.respond' },
  });

  return {
    useUserConnections,
    usePendingRequests,
    useSendConnectionRequest,
    useRespondToConnectionRequest,
  };
};
