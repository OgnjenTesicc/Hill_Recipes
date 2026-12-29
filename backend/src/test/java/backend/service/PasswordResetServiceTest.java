package backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailSendException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import backend.entity.PasswordResetToken;
import backend.entity.User;
import backend.repository.PasswordResetTokenRepository;
import backend.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
public class PasswordResetServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordResetTokenRepository tokenRepository;

    @Mock
    private EmailService emailService;

    @InjectMocks
    private PasswordResetService service;

    private User activeUser() {
        User user = new User();
        user.setId(1L);
        user.setEmail("user@test.local");
        user.setActive(true);
        return user;
    }

    private PasswordResetToken resetToken(User user, LocalDateTime expiresAt) {
        PasswordResetToken token = new PasswordResetToken();
        token.setUser(user);
        token.setExpiresAt(expiresAt);
        return token;
    }

    @Test
    public void requestPasswordResetCreatesTokenAndSendsEmail() {

        User user = activeUser();
        when(userRepository.findByEmailForPasswordReset(user.getEmail())).thenReturn(Optional.of(user));
        when(tokenRepository.findByUser_Id(1L)).thenReturn(Optional.empty());

        service.requestPasswordReset(user.getEmail());

        ArgumentCaptor<PasswordResetToken> saved = ArgumentCaptor.forClass(PasswordResetToken.class);
        ArgumentCaptor<String> sent = ArgumentCaptor.forClass(String.class);

        verify(tokenRepository).save(saved.capture());
        verify(emailService).sendPasswordResetEmail(eq(user.getEmail()), sent.capture());

        assertEquals(user, saved.getValue().getUser());
        assertEquals(64, saved.getValue().getTokenHash().length());
        assertNotEquals(sent.getValue(), saved.getValue().getTokenHash());
        assertTrue(saved.getValue().getExpiresAt().isAfter(LocalDateTime.now().plusMinutes(59)));
        assertFalse(saved.getValue().getExpiresAt().isAfter(LocalDateTime.now().plusHours(1)));
    }

    @Test
    public void unknownEmailDoesNotCreateTokenOrSendEmail() {

        when(userRepository.findByEmailForPasswordReset("unknown@test.local"))
                .thenReturn(Optional.empty());

        assertDoesNotThrow(() -> service.requestPasswordReset("unknown@test.local"));

        verifyNoInteractions(tokenRepository, emailService);
    }

    @Test
    public void inactiveUserDoesNotReceiveResetEmail() {

        User user = activeUser();
        user.setActive(false);
        when(userRepository.findByEmailForPasswordReset(user.getEmail())).thenReturn(Optional.of(user));

        assertDoesNotThrow(() -> service.requestPasswordReset(user.getEmail()));

        verifyNoInteractions(tokenRepository, emailService);
    }

    @Test
    public void requestingAgainReplacesPreviousToken() {

        User user = activeUser();
        PasswordResetToken previousToken = resetToken(user, LocalDateTime.now().plusMinutes(10));
        previousToken.setTokenHash("previous-hash");

        when(userRepository.findByEmailForPasswordReset(user.getEmail())).thenReturn(Optional.of(user));
        when(tokenRepository.findByUser_Id(1L)).thenReturn(Optional.of(previousToken));

        service.requestPasswordReset(user.getEmail());

        assertNotEquals("previous-hash", previousToken.getTokenHash());
        assertTrue(previousToken.getExpiresAt().isAfter(LocalDateTime.now().plusMinutes(59)));
        verify(tokenRepository).save(previousToken);
    }

    @Test
    public void emailFailureDoesNotExposeAccountOrReplaceToken() {

        User user = activeUser();
        PasswordResetToken previousToken = resetToken(user, LocalDateTime.now().plusMinutes(10));
        previousToken.setTokenHash("previous-hash");

        when(userRepository.findByEmailForPasswordReset(user.getEmail())).thenReturn(Optional.of(user));
        when(tokenRepository.findByUser_Id(1L)).thenReturn(Optional.of(previousToken));
        doThrow(new MailSendException("Mail unavailable"))
                .when(emailService).sendPasswordResetEmail(eq(user.getEmail()), anyString());

        assertDoesNotThrow(() -> service.requestPasswordReset(user.getEmail()));

        assertEquals("previous-hash", previousToken.getTokenHash());
        verify(tokenRepository, never()).save(any(PasswordResetToken.class));
    }

    @Test
    public void resetPasswordSuccessfullyConsumesToken() {

        User user = activeUser();
        PasswordResetToken token = resetToken(user, LocalDateTime.now().plusMinutes(30));

        when(tokenRepository.findUserIdByTokenHash(anyString()))
                .thenReturn(Optional.of(1L), Optional.empty());
        when(userRepository.findByIdForPasswordReset(1L)).thenReturn(Optional.of(user));
        when(tokenRepository.findByTokenHash(anyString())).thenReturn(Optional.of(token));

        service.resetPassword("valid-token", "NewPassword456!");

        assertTrue(new BCryptPasswordEncoder().matches("NewPassword456!", user.getPasswordHash()));
        verify(userRepository).save(user);
        verify(tokenRepository).delete(token);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.resetPassword("valid-token", "AnotherPassword789!"));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(userRepository, times(1)).save(user);
    }

    @Test
    public void expiredTokenIsRejected() {

        User user = activeUser();
        PasswordResetToken token = resetToken(user, LocalDateTime.now().minusMinutes(1));

        when(tokenRepository.findUserIdByTokenHash(anyString())).thenReturn(Optional.of(1L));
        when(userRepository.findByIdForPasswordReset(1L)).thenReturn(Optional.of(user));
        when(tokenRepository.findByTokenHash(anyString())).thenReturn(Optional.of(token));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.resetPassword("expired-token", "NewPassword456!"));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(userRepository, never()).save(any(User.class));
        verify(tokenRepository, never()).delete(any(PasswordResetToken.class));
    }

    @Test
    public void invalidTokenIsRejected() {

        when(tokenRepository.findUserIdByTokenHash(anyString())).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.resetPassword("invalid-token", "NewPassword456!"));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verifyNoInteractions(userRepository);
    }

    @Test
    public void tokenChangedWhileWaitingForUserLockIsRejected() {

        User user = activeUser();

        when(tokenRepository.findUserIdByTokenHash(anyString())).thenReturn(Optional.of(1L));
        when(userRepository.findByIdForPasswordReset(1L)).thenReturn(Optional.of(user));
        when(tokenRepository.findByTokenHash(anyString())).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.resetPassword("replaced-token", "NewPassword456!"));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    public void passwordLongerThan72BytesIsRejected() {

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.resetPassword("valid-token", "Aa1" + "a".repeat(70)));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verifyNoInteractions(userRepository, tokenRepository);
    }
}
