import { proxyAxios } from "@/lib/axios";
import { PROXY_ENDPOINTS } from "@/constants/api-endpoints";
import type {
  MessageRequest,
  DirectChat,
  DirectMessage,
  SendMessagePayload,
  VoiceUploadResponse,
  AttachmentUploadResponse,
} from "@/types/api.types";

const messagingService = {
  /**
   * Create or fetch a direct chat session with a connected user.
   */
  createChat: async (recipientId: string): Promise<DirectChat> => {
    const response = await proxyAxios.post(PROXY_ENDPOINTS.MESSAGING.CREATE_CHAT, {
      recipientId,
    });
    return response.data?.data || response.data;
  },

  /**
   * Send a message request to an unconnected user.
   */
  sendRequest: async (receiverId: string, message: string): Promise<MessageRequest> => {
    const response = await proxyAxios.post(PROXY_ENDPOINTS.MESSAGING.SEND_REQUEST, {
      receiverId,
      message,
    });
    return response.data?.data || response.data;
  },

  /**
   * Respond to a pending message request (Accept or Decline).
   */
  respondRequest: async (id: string, status: "ACCEPTED" | "DECLINED"): Promise<any> => {
    const response = await proxyAxios.patch(PROXY_ENDPOINTS.MESSAGING.RESPOND_REQUEST(id), {
      status,
    });
    return response.data?.data || response.data;
  },

  /**
   * List pending message requests (sent or received).
   */
  getRequests: async (direction: "sent" | "received" = "received"): Promise<MessageRequest[]> => {
    const response = await proxyAxios.get(PROXY_ENDPOINTS.MESSAGING.LIST_REQUESTS, {
      params: { direction },
    });
    return response.data?.data || response.data || [];
  },

  /**
   * List all direct chats the authenticated user is part of.
   */
  getChats: async (): Promise<DirectChat[]> => {
    const response = await proxyAxios.get(PROXY_ENDPOINTS.MESSAGING.LIST_CHATS);
    return response.data?.data || response.data || [];
  },

  /**
   * Fetch message history for a direct chat.
   */
  getChatMessages: async (
    chatId: string,
    limit = 50,
    beforeId?: string
  ): Promise<DirectMessage[]> => {
    const response = await proxyAxios.get(PROXY_ENDPOINTS.MESSAGING.MESSAGES(chatId), {
      params: { limit, beforeId },
    });
    return response.data?.data || response.data || [];
  },

  /**
   * Send a direct message / voice note in a chat.
   */
  sendDirectMessage: async (chatId: string, payload: SendMessagePayload): Promise<DirectMessage> => {
    const sanitized = payload.attachments
      ? {
          ...payload,
          attachments: payload.attachments.map(({ previewUrl: _p, ...rest }) => rest),
        }
      : payload;
    const response = await proxyAxios.post(PROXY_ENDPOINTS.MESSAGING.MESSAGES(chatId), sanitized);
    return response.data?.data || response.data;
  },

  /**
   * Mark all unread messages in a chat as read.
   */
  markChatAsRead: async (chatId: string): Promise<{ success: boolean }> => {
    const response = await proxyAxios.patch(PROXY_ENDPOINTS.MESSAGING.READ(chatId));
    return response.data?.data || response.data;
  },

  /**
   * Toggle emoji reaction on a message.
   */
  toggleReaction: async (messageId: string, emoji: string): Promise<any> => {
    const response = await proxyAxios.post(PROXY_ENDPOINTS.MESSAGING.REACTION(messageId), {
      emoji,
    });
    return response.data?.data || response.data;
  },

  /**
   * Archive or unarchive a direct chat conversation.
   */
  archiveChat: async (chatId: string, isArchived: boolean): Promise<any> => {
    const response = await proxyAxios.patch(PROXY_ENDPOINTS.MESSAGING.ARCHIVE(chatId), {
      isArchived,
    });
    return response.data?.data || response.data;
  },

  /**
   * Soft delete direct chat conversation history.
   */
  deleteChat: async (chatId: string): Promise<any> => {
    const response = await proxyAxios.delete(PROXY_ENDPOINTS.MESSAGING.DELETE_CHAT(chatId));
    return response.data?.data || response.data;
  },

  /**
   * Upload a recorded voice note. Returns the Supabase storage path to submit as voiceUrl
   * on sendDirectMessage, plus a short-lived signed URL for immediate preview.
   */
  uploadVoiceNote: async (
    file: Blob,
    durationSeconds: number,
    filename = "voice-note.webm"
  ): Promise<VoiceUploadResponse> => {
    const formData = new FormData();
    formData.append("voice", file, filename);
    formData.append("durationSeconds", String(Math.max(1, Math.round(durationSeconds))));
    const response = await proxyAxios.post(PROXY_ENDPOINTS.MESSAGING.VOICE, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data?.data || response.data;
  },

  /**
   * Upload a file attachment for a direct message. Returns the storage path and a
   * short-lived signed URL. Submit the returned path, name, mimeType, and size inside
   * the attachments array when calling sendDirectMessage.
   */
  uploadAttachment: async (file: File): Promise<AttachmentUploadResponse> => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await proxyAxios.post(PROXY_ENDPOINTS.MESSAGING.ATTACHMENTS, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data?.data || response.data;
  },
};

export default messagingService;
