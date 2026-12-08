package backend.dto;

import java.time.LocalDateTime;

import backend.entity.ReportContentType;
import backend.entity.ReportStatus;

public record ReportResponse(
        Long id,
        ReportContentType contentType,
        Long contentId,
        String reason,
        String description,
        ReportStatus status,
        LocalDateTime createdAt
) {
}
