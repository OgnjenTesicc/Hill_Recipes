package backend.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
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
        return send(recipient, type, message, null);
    }

    /** targetId is the id of the report or the proposal the notification is about. */
    public Notification send(User recipient, NotificationType type, String message, Long targetId) {
        Notification notification = new Notification();
        notification.setRecipient(recipient);
        notification.setType(type);
        notification.setMessage(message);
        notification.setCreatedAt(LocalDateTime.now());
        notification.setRead(false);
        notification.setTargetId(targetId);

        Notification saved = notificationRepository.save(notification);

        String username = recipient.getUsername();
        String json = NotificationMessage.from(saved).toJson();

        // Inside a transaction the message goes out after the commit. Otherwise the page
        // asks for the number or the list at once and does not find the new data yet.
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    sessions.send(username, json);
                }
            });
        } else {
            sessions.send(username, json);
        }

        return saved;
    }

    public Notification send(String username, NotificationType type, String message) {
        User recipient = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Korisnik nije pronađen"));

        return send(recipient, type, message);
    }

    /** Returns only the notifications of the given user, the newest first. */
    @Transactional(readOnly = true)
    public List<NotificationMessage> getMyNotifications(String username) {
        return notificationRepository.findByRecipientUsernameOrderByCreatedAtDescIdDesc(username).stream()
                .map(NotificationMessage::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public long countUnread(String username) {
        return notificationRepository.countByRecipientUsernameAndReadFalse(username);
    }

    /**
     * Marks a notification of the given user as read or unread. A notification
     * of another user is treated as not found.
     */
    @Transactional
    public NotificationMessage setRead(String username, Long id, boolean read) {
        Notification notification = notificationRepository.findByIdAndRecipientUsername(id, username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Obaveštenje nije pronađeno"));

        notification.setRead(read);
        return NotificationMessage.from(notificationRepository.save(notification));
    }
}
