package backend.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SuggestCategoryRequest(
        @NotNull(message = "Kategorija je obavezna")
        Long categoryId,

        @Size(max = 500, message = "Napomena može imati najviše 500 karaktera")
        String note) {
}
