package backend.dto;

import java.time.LocalDateTime;

import backend.entity.ReportContentType;
import backend.entity.ReportStatus;

/**
 * A report as the administrator sees it. contentName is null when the name of
 * the reported content is not known.
 */
public record AdminReportResponse(
        Long id,
        ReportContentType contentType,
        Long contentId,
        String contentName,
        boolean contentRemoved,
        String reason,
        String description,
        ReportStatus status,
        String reporterUsername,
        LocalDateTime createdAt,
        String rejectionReason
) {
}
