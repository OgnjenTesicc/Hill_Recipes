import { NotificationType } from '../../shared/models/notification';

// The page a notification leads to, or null when it has none. The administrator
// opens the administrator page of the same kind of content.
export function notificationTarget(type: NotificationType, isAdmin: boolean): string | null {
  switch (type) {
    case 'REPORT':
      return isAdmin ? '/admin/reports' : '/reports';
    case 'CATEGORY_PROPOSAL':
      // The user is taken to the table with the decisions, not to the form above it.
      return isAdmin ? '/admin/category-proposals' : '/category-proposals#moji-predlozi';
    case 'INGREDIENT_EXPIRY':
      return '/ingredients';
    case 'SHOPPING_REMINDER':
      return '/shopping-lists';
    default:
      return null;
  }
}
