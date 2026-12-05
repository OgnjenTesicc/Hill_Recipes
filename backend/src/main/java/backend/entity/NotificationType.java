package backend.entity;

/**
 * Kinds of notifications. The values match the cards that will send them,
 * so those cards do not need to change this file.
 */
public enum NotificationType {
    GENERAL,
    REPORT,
    INGREDIENT_EXPIRY,
    SHOPPING_REMINDER,
    CATEGORY_PROPOSAL
}
