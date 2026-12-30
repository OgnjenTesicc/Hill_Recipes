package backend.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import backend.entity.PasswordResetToken;
import backend.entity.User;
import backend.repository.PasswordResetTokenRepository;
import backend.repository.UserRepository;

@Service
public class PasswordResetService {

    private static final Logger logger = LoggerFactory.getLogger(PasswordResetService.class);

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final EmailService emailService;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public PasswordResetService(UserRepository userRepository,
            PasswordResetTokenRepository tokenRepository,
            EmailService emailService) {

        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.emailService = emailService;
    }

    @Transactional
    public void requestPasswordReset(String email) {

        User user = userRepository.findByEmailForPasswordReset(email.trim())
                .filter(User::isActive)
                .orElse(null);

        if (user == null) {
            return;
        }

        PasswordResetToken resetToken = tokenRepository.findByUser_Id(user.getId())
                .orElseGet(PasswordResetToken::new);

        String token = UUID.randomUUID().toString();

        try {
            emailService.sendPasswordResetEmail(user.getEmail(), token);
        } catch (MailException exception) {
            // Keep the public response identical even when sending fails.
            logger.warn("Password reset email could not be sent.");
            return;
        }

        resetToken.setUser(user);
        resetToken.setTokenHash(hashToken(token));
        resetToken.setExpiresAt(LocalDateTime.now().plusHours(1));

        tokenRepository.save(resetToken);
    }

    @Transactional
    public void resetPassword(String token, String newPassword) {

        if (newPassword.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nova lozinka je predugačka.");
        }

        String tokenHash = hashToken(token);

        Long userId = tokenRepository.findUserIdByTokenHash(tokenHash)
                .orElseThrow(this::invalidToken);

        // Both issuing and consuming a token lock the same user first.
        User user = userRepository.findByIdForPasswordReset(userId)
                .filter(User::isActive)
                .orElseThrow(this::invalidToken);

        PasswordResetToken resetToken = tokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(this::invalidToken);

        if (!resetToken.getExpiresAt().isAfter(LocalDateTime.now())) {
            throw invalidToken();
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        tokenRepository.delete(resetToken);
    }

    private ResponseStatusException invalidToken() {
        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Link za resetovanje lozinke je nevažeći ili je istekao.");
    }

    private String hashToken(String token) {

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available.", exception);
        }
    }
}
