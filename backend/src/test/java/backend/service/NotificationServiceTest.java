package backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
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

@ExtendWith(MockitoExtension.class)
public class NotificationServiceTest {

    @Mock
    private NotificationRepository notificationRepository;

    @Mock
    private NotificationSessions sessions;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private NotificationService notificationService;

    @Test
    public void sendSavesNotificationAndPushesItToRecipient() {
        User user = new User();
        user.setUsername("marko");
        when(notificationRepository.save(any(Notification.class))).thenAnswer(call -> {
            Notification notification = call.getArgument(0);
            notification.setId(5L);
            return notification;
        });

        Notification saved = notificationService.send(user, NotificationType.GENERAL, "Zdravo");

        assertEquals(user, saved.getRecipient());
        assertEquals("Zdravo", saved.getMessage());
        assertEquals(NotificationType.GENERAL, saved.getType());
        assertFalse(saved.isRead());

        ArgumentCaptor<String> json = ArgumentCaptor.forClass(String.class);
        verify(sessions).send(eq("marko"), json.capture());
        assertTrue(json.getValue().contains("\"message\":\"Zdravo\""));
        assertTrue(json.getValue().contains("\"id\":5"));
    }

    @Test
    public void sendWithTargetKeepsTheIdOfTheContent() {
        User user = new User();
        user.setUsername("marko");
        when(notificationRepository.save(any(Notification.class))).thenAnswer(call -> {
            Notification notification = call.getArgument(0);
            notification.setId(7L);
            return notification;
        });

        Notification saved = notificationService.send(user, NotificationType.REPORT, "Prijava", 12L);

        assertEquals(Long.valueOf(12L), saved.getTargetId());
        ArgumentCaptor<String> json = ArgumentCaptor.forClass(String.class);
        verify(sessions).send(eq("marko"), json.capture());
        assertTrue(json.getValue().contains("\"targetId\":12"));
    }

    @Test
    public void sendWithoutTargetHasNoTargetInMessage() {
        User user = new User();
        user.setUsername("marko");
        when(notificationRepository.save(any(Notification.class))).thenAnswer(call -> call.getArgument(0));

        Notification saved = notificationService.send(user, NotificationType.GENERAL, "Zdravo");

        assertTrue(saved.getTargetId() == null);
        ArgumentCaptor<String> json = ArgumentCaptor.forClass(String.class);
        verify(sessions).send(eq("marko"), json.capture());
        assertTrue(json.getValue().contains("\"targetId\":null"));
    }

    @Test
    public void sendInsideTransactionPushesOnlyAfterCommit() {
        User user = new User();
        user.setUsername("marko");
        when(notificationRepository.save(any(Notification.class))).thenAnswer(call -> {
            Notification notification = call.getArgument(0);
            notification.setId(6L);
            return notification;
        });

        TransactionSynchronizationManager.initSynchronization();
        try {
            notificationService.send(user, NotificationType.GENERAL, "Zdravo");

            verify(sessions, never()).send(any(), any());

            TransactionSynchronizationManager.getSynchronizations()
                    .forEach(TransactionSynchronization::afterCommit);

            verify(sessions).send(eq("marko"), any());
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    public void sendByUsernameRejectsUnknownUser() {
        when(userRepository.findByUsername("nepoznat")).thenReturn(Optional.empty());

        assertThrows(ResponseStatusException.class,
                () -> notificationService.send("nepoznat", NotificationType.GENERAL, "Zdravo"));

        verify(notificationRepository, never()).save(any(Notification.class));
    }

    @Test
    public void getMyNotificationsReturnsOnlyNotificationsOfThatUser() {
        Notification newer = notification(2L, "Nova prijava", false);
        Notification older = notification(1L, "Stara poruka", true);
        when(notificationRepository.findByRecipientUsernameOrderByCreatedAtDescIdDesc("marko"))
                .thenReturn(List.of(newer, older));

        List<NotificationMessage> result = notificationService.getMyNotifications("marko");

        assertEquals(2, result.size());
        assertEquals("Nova prijava", result.get(0).message());
        assertFalse(result.get(0).read());
        assertTrue(result.get(1).read());
        verify(notificationRepository).findByRecipientUsernameOrderByCreatedAtDescIdDesc("marko");
    }

    @Test
    public void getMyNotificationsIsEmptyWhenUserHasNone() {
        when(notificationRepository.findByRecipientUsernameOrderByCreatedAtDescIdDesc("ana"))
                .thenReturn(List.of());

        assertTrue(notificationService.getMyNotifications("ana").isEmpty());
    }

    @Test
    public void countUnreadCountsOnlyUnreadNotificationsOfThatUser() {
        when(notificationRepository.countByRecipientUsernameAndReadFalse("marko")).thenReturn(3L);

        assertEquals(3L, notificationService.countUnread("marko"));
    }

    @Test
    public void setReadMarksNotificationOfThatUserAsRead() {
        Notification stored = notification(4L, "Nova prijava", false);
        when(notificationRepository.findByIdAndRecipientUsername(4L, "marko")).thenReturn(Optional.of(stored));
        when(notificationRepository.save(any(Notification.class))).thenAnswer(call -> call.getArgument(0));

        NotificationMessage result = notificationService.setRead("marko", 4L, true);

        assertTrue(result.read());
        assertTrue(stored.isRead());
    }

    @Test
    public void setReadMarksNotificationAsUnreadAgain() {
        Notification stored = notification(4L, "Stara poruka", true);
        when(notificationRepository.findByIdAndRecipientUsername(4L, "marko")).thenReturn(Optional.of(stored));
        when(notificationRepository.save(any(Notification.class))).thenAnswer(call -> call.getArgument(0));

        NotificationMessage result = notificationService.setRead("marko", 4L, false);

        assertFalse(result.read());
        assertFalse(stored.isRead());
    }

    @Test
    public void setReadRejectsNotificationOfAnotherUser() {
        when(notificationRepository.findByIdAndRecipientUsername(4L, "ana")).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> notificationService.setRead("ana", 4L, true));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verify(notificationRepository, never()).save(any(Notification.class));
    }

    private static Notification notification(Long id, String message, boolean read) {
        Notification notification = new Notification();
        notification.setId(id);
        notification.setType(NotificationType.GENERAL);
        notification.setMessage(message);
        notification.setCreatedAt(LocalDateTime.now());
        notification.setRead(read);
        return notification;
    }
}
