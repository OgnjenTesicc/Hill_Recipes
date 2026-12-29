package backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class ChangePasswordRequest {

    @NotBlank(message = "Stara lozinka je obavezna.")
    private String oldPassword;

    @NotBlank(message = "Nova lozinka je obavezna.")
    @Size(min = 8, max = 100,
            message = "Lozinka mora imati između 8 i 100 znakova.")
    @Pattern(
            regexp = "(?s)^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).*$",
            message = "Lozinka mora sadržati veliko i malo slovo i broj."
    )
    private String newPassword;

    public ChangePasswordRequest() {
    }

    public String getOldPassword() {
        return oldPassword;
    }

    public void setOldPassword(String oldPassword) {
        this.oldPassword = oldPassword;
    }

    public String getNewPassword() {
        return newPassword;
    }

    public void setNewPassword(String newPassword) {
        this.newPassword = newPassword;
    }
}