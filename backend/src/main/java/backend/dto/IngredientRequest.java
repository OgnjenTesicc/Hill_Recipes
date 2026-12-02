package backend.dto;

import java.util.Set;

import backend.entity.IngredientType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record IngredientRequest(
        @NotBlank(message = "Naziv je obavezan") @Size(max = 100, message = "Naziv je predugačak") String name,
        @NotNull(message = "Kategorija je obavezna") Long categoryId,
        @NotBlank(message = "Merna jedinica je obavezna") @Size(max = 30, message = "Merna jedinica je predugačka") String unit,
        @NotNull(message = "Tip je obavezan") IngredientType type,
        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "Boja mora biti u obliku #aabbcc") String textColor,
        Set<Long> allergenIds) {
}
