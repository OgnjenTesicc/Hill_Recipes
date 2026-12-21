import { notificationTarget } from './notification-target';

describe('notificationTarget', () => {
  it('leads a user to the pages of the user', () => {
    expect(notificationTarget('REPORT', false)).toBe('/reports');
    expect(notificationTarget('CATEGORY_PROPOSAL', false)).toBe('/category-proposals#moji-predlozi');
  });

  it('leads an administrator to the administrator pages', () => {
    expect(notificationTarget('REPORT', true)).toBe('/admin/reports');
    expect(notificationTarget('CATEGORY_PROPOSAL', true)).toBe('/admin/category-proposals');
  });

  it('leads an administrator to the one report or proposal when the id is known', () => {
    expect(notificationTarget('REPORT', true, 5)).toBe('/admin/reports/5');
    expect(notificationTarget('CATEGORY_PROPOSAL', true, 7)).toBe('/admin/category-proposals?proposal=7');
  });

  it('leads a user to the row of the proposal in the table when the id is known', () => {
    expect(notificationTarget('CATEGORY_PROPOSAL', false, 7)).toBe(
      '/category-proposals?proposal=7#moji-predlozi',
    );
  });

  it('leads reminders to ingredients and shopping lists', () => {
    expect(notificationTarget('INGREDIENT_EXPIRY', false)).toBe('/ingredients');
    expect(notificationTarget('SHOPPING_REMINDER', false)).toBe('/shopping-lists');
  });

  it('has no page for a general notification', () => {
    expect(notificationTarget('GENERAL', false)).toBeNull();
  });
});
