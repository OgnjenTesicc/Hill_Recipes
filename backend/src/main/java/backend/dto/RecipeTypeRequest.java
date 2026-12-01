package backend.dto;

import backend.entity.RecipeTypeKind;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RecipeTypeRequest(
        @NotNull(message = "Kind is required") RecipeTypeKind kind,
        @NotBlank(message = "Name is required") @Size(max = 100, message = "Name is too long") String name) {
}
