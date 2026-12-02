package backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AllergenRequest(
        @NotBlank(message = "Naziv je obavezan") @Size(max = 100, message = "Naziv je predugačak") String name,
        @Size(max = 500, message = "Opis je predugačak") String description) {
}
