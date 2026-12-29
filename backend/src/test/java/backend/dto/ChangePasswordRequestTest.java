package backend.dto;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;
import jakarta.validation.Validation;
import jakarta.validation.ValidatorFactory;

public class ChangePasswordRequestTest {

    @Test
    public void validPasswordRequest() {

        ChangePasswordRequest request = new ChangePasswordRequest();
        request.setOldPassword("OldPassword123");
        request.setNewPassword("NewPassword456");

        try (ValidatorFactory factory =
                Validation.buildDefaultValidatorFactory()) {

            assertTrue(factory.getValidator()
                    .validate(request).isEmpty());
        }
    }

    @Test
    public void invalidNewPasswords() {

        String[] passwords = {
                "",
                "Abc12",
                "abcdefgh1",
                "ABCDEFGH1",
                "Abcdefgh"
        };

        try (ValidatorFactory factory =
                Validation.buildDefaultValidatorFactory()) {

            for (String password : passwords) {

                ChangePasswordRequest request =
                        new ChangePasswordRequest();

                request.setOldPassword("OldPassword123");
                request.setNewPassword(password);

                assertFalse(factory.getValidator()
                        .validate(request).isEmpty());
            }
        }
    }

    @Test
    public void missingOldPassword() {

        ChangePasswordRequest request = new ChangePasswordRequest();
        request.setOldPassword("");
        request.setNewPassword("NewPassword456");

        try (ValidatorFactory factory =
                Validation.buildDefaultValidatorFactory()) {

            assertFalse(factory.getValidator()
                    .validate(request).isEmpty());
        }
    }
}