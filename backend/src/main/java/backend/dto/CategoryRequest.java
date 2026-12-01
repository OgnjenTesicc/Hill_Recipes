package backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategoryRequest(
        @NotBlank(message = "Naziv je obavezan") @Size(max = 100, message = "Naziv je predugačak") String name) {
}
