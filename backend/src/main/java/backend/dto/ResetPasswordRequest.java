package backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(

        @NotBlank(message = "Token za resetovanje je obavezan.")
        @Size(max = 200, message = "Token za resetovanje nije ispravan.")
        String token,

        @NotBlank(message = "Nova lozinka je obavezna.")
        @Size(min = 8, max = 100, message = "Lozinka mora imati između 8 i 100 znakova.")
        @Pattern(regexp = "(?s)^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).*$",
                message = "Lozinka mora sadržati veliko i malo slovo i broj.")
        String newPassword) {
}
