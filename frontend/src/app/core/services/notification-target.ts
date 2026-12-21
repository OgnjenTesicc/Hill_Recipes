import { NotificationType } from '../../shared/models/notification';

// The page a notification leads to, or null when it has none. The administrator
// opens the administrator page of the same kind of content, the page of one report
// or one proposal when the notification knows which one.
export function notificationTarget(
  type: NotificationType,
  isAdmin: boolean,
  targetId?: number | null,
): string | null {
  switch (type) {
    case 'REPORT':
      if (isAdmin) {
        return targetId ? `/admin/reports/${targetId}` : '/admin/reports';
      }
      return '/reports';
    case 'CATEGORY_PROPOSAL':
      // The user is taken to the table with the decisions, not to the form above it.
      if (isAdmin) {
        return targetId ? `/admin/category-proposals?proposal=${targetId}` : '/admin/category-proposals';
      }
      return targetId
        ? `/category-proposals?proposal=${targetId}#moji-predlozi`
        : '/category-proposals#moji-predlozi';
    case 'INGREDIENT_EXPIRY':
      return '/ingredients';
    case 'SHOPPING_REMINDER':
      return '/shopping-lists';
    default:
      return null;
  }
}
