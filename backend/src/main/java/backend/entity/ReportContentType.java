package backend.entity;

/**
 * What kind of content a report is about. The content itself is referenced
 * only by its number, because recipes, comments and photos are separate cards.
 */
public enum ReportContentType {
    RECIPE,
    COMMENT,
    PHOTO
}
