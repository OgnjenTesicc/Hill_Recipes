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

export interface NotificationKind {
  type: NotificationType;
  description: string;
}

// The kinds of notifications each role receives, with what each one means for that role.
export const USER_NOTIFICATION_KINDS: NotificationKind[] = [
  { type: 'REPORT', description: 'Odluka administratora o sadržaju koji ste prijavili.' },
  { type: 'CATEGORY_PROPOSAL', description: 'Odluka administratora o kategoriji koju ste predložili.' },
  { type: 'INGREDIENT_EXPIRY', description: 'Namirnici uskoro ističe rok trajanja.' },
  { type: 'SHOPPING_REMINDER', description: 'Podsetnik za planiranu kupovinu.' },
];

export const ADMIN_NOTIFICATION_KINDS: NotificationKind[] = [
  { type: 'REPORT', description: 'Nova prijava sadržaja koju treba obraditi.' },
  { type: 'CATEGORY_PROPOSAL', description: 'Novi predlog kategorije namirnica koji čeka odluku.' },
];
