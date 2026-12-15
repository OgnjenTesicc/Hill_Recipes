package backend.dto;

import jakarta.validation.constraints.NotNull;

public record AcceptReportRequest(
        @NotNull(message = "Izaberite da li se sadržaj uklanja.")
        Boolean removeContent
) {
}
