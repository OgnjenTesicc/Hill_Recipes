package backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record ForgotPasswordRequest(

        @NotBlank(message = "Email adresa je obavezna.")
        @Email(message = "Unesite ispravnu email adresu.")
        String email) {
}
