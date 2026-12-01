package backend.dto;

import backend.entity.RecipeTypeKind;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RecipeTypeRequest(
        @NotNull(message = "Vrsta je obavezna") RecipeTypeKind kind,
        @NotBlank(message = "Naziv je obavezan") @Size(max = 100, message = "Naziv je predugačak") String name) {
}
