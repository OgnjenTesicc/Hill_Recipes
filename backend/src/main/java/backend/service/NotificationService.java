package backend.service;

import java.time.LocalDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import backend.dto.NotificationMessage;
import backend.entity.Notification;
import backend.entity.NotificationType;
import backend.entity.User;
import backend.repository.NotificationRepository;
import backend.repository.UserRepository;
import backend.websocket.NotificationSessions;

/**
 * The only place that sends notifications. Other services call send(...):
 * the notification is saved in the database and, if the recipient is
 * connected, sent to them immediately.
 */
@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final NotificationSessions sessions;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository notificationRepository, NotificationSessions sessions,
            UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.sessions = sessions;
        this.userRepository = userRepository;
    }

    public Notification send(User recipient, NotificationType type, String message) {
        Notification notification = new Notification();
        notification.setRecipient(recipient);
        notification.setType(type);
        notification.setMessage(message);
        notification.setCreatedAt(LocalDateTime.now());
        notification.setRead(false);

        Notification saved = notificationRepository.save(notification);

        sessions.send(recipient.getUsername(), NotificationMessage.from(saved).toJson());

        return saved;
    }

    public Notification send(String username, NotificationType type, String message) {
        User recipient = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Korisnik nije pronađen"));

        return send(recipient, type, message);
    }
}
