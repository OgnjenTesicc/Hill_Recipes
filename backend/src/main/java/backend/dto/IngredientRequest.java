package backend.dto;

import java.util.Set;

import backend.entity.IngredientType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record IngredientRequest(
        @NotBlank(message = "Name is required") @Size(max = 100, message = "Name is too long") String name,
        @NotNull(message = "Category is required") Long categoryId,
        @NotBlank(message = "Unit is required") @Size(max = 30, message = "Unit is too long") String unit,
        @NotNull(message = "Type is required") IngredientType type,
        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "Colour must look like #aabbcc") String textColor,
        Set<Long> allergenIds) {
}
