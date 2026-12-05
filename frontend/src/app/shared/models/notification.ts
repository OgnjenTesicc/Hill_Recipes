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
}
