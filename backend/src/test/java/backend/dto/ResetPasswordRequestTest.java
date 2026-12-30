package backend.dto;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;

import jakarta.validation.Validation;
import jakarta.validation.ValidatorFactory;

public class ResetPasswordRequestTest {

    @Test
    public void validRequestsPassValidation() {
        try (ValidatorFactory factory = Validation.buildDefaultValidatorFactory()) {
            assertTrue(factory.getValidator().validate(
                    new ForgotPasswordRequest("user@test.local")).isEmpty());

            assertTrue(factory.getValidator().validate(
                    new ResetPasswordRequest("token", "NewPassword123")).isEmpty());
        }
    }

    @Test
    public void invalidEmailIsRejected() {
        try (ValidatorFactory factory = Validation.buildDefaultValidatorFactory()) {
            assertFalse(factory.getValidator().validate(
                    new ForgotPasswordRequest("not-an-email")).isEmpty());
            assertFalse(factory.getValidator().validate(
                    new ForgotPasswordRequest("")).isEmpty());
        }
    }

    @Test
    public void weakPasswordsAndMissingTokenAreRejected() {
        try (ValidatorFactory factory = Validation.buildDefaultValidatorFactory()) {
            for (String password : new String[] {"", "abc12345", "ABC12345", "Abcdefgh", "Abc12"}) {
                assertFalse(factory.getValidator().validate(
                        new ResetPasswordRequest("token", password)).isEmpty());
            }
            assertFalse(factory.getValidator().validate(
                    new ResetPasswordRequest("", "NewPassword123")).isEmpty());
        }
    }
}
