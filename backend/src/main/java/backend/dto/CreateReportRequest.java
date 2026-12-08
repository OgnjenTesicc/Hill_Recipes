package backend.dto;

import backend.entity.ReportContentType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public class CreateReportRequest {

    @NotNull(message = "Vrsta sadržaja je obavezna.")
    private ReportContentType contentType;

    @NotNull(message = "Sadržaj koji se prijavljuje je obavezan.")
    @Positive(message = "Oznaka sadržaja nije ispravna.")
    private Long contentId;

    @NotBlank(message = "Razlog prijave je obavezan.")
    @Size(max = 255, message = "Razlog može imati najviše 255 karaktera.")
    private String reason;

    @Size(max = 1000, message = "Opis može imati najviše 1000 karaktera.")
    private String description;

    public CreateReportRequest() {
    }

    public ReportContentType getContentType() {
        return contentType;
    }

    public void setContentType(ReportContentType contentType) {
        this.contentType = contentType;
    }

    public Long getContentId() {
        return contentId;
    }

    public void setContentId(Long contentId) {
        this.contentId = contentId;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
