package backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RejectCategoryProposalRequest(
        @NotBlank(message = "Razlog odbijanja je obavezan")
        @Size(max = 500, message = "Razlog odbijanja može imati najviše 500 karaktera")
        String reason) {
}
