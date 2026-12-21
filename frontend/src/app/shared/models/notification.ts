export type NotificationType =
  | 'GENERAL'
  | 'REPORT'
  | 'INGREDIENT_EXPIRY'
  | 'SHOPPING_REMINDER'
  | 'CATEGORY_PROPOSAL';

export interface AppNotification {
  id: number;
  type: NotificationType;
  message: string;
  createdAt: string;
  read: boolean;
  // Id of the report or the proposal the notification is about, when there is one.
  targetId?: number | null;
}

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  GENERAL: 'Obaveštenje',
  REPORT: 'Prijava sadržaja',
  INGREDIENT_EXPIRY: 'Rok trajanja',
  SHOPPING_REMINDER: 'Kupovina',
  CATEGORY_PROPOSAL: 'Predlog kategorije',
};
