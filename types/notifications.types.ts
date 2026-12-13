export type NotificationType =
  | "INVITE"
  | "SYSTEM"
  | "PROJECT_CREATED"
  | "TASK_ASSIGNED"
  | "MESSAGE"
  | 'PROJECT_DEADLINE_CHANGED'
  | 'MILESTONE_DUE_DATE_CHANGED'
  | 'ESCROW_FUNDING_DEADLINE_APPROACHING'
  | 'ESCROW_FUNDING_DEADLINE_PASSED';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  link: string | null;
  createdAt: string;
  updatedAt: string;
}
