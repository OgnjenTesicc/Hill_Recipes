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

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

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
    public void sendByUsernameRejectsUnknownUser() {
        when(userRepository.findByUsername("nepoznat")).thenReturn(Optional.empty());

        assertThrows(ResponseStatusException.class,
                () -> notificationService.send("nepoznat", NotificationType.GENERAL, "Zdravo"));

        verify(notificationRepository, never()).save(any(Notification.class));
    }
}
