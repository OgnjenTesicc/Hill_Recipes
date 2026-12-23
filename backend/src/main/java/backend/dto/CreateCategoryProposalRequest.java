package backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateCategoryProposalRequest(
        @NotBlank(message = "Element za koji je potrebna kategorija je obavezan")
        @Size(max = 255, message = "Element može imati najviše 255 karaktera")
        String element,

        @NotBlank(message = "Predloženi naziv je obavezan")
        @Size(max = 100, message = "Predloženi naziv može imati najviše 100 karaktera")
        String proposedName,

        @Size(max = 1000, message = "Objašnjenje može imati najviše 1000 karaktera")
        String explanation) {
}
