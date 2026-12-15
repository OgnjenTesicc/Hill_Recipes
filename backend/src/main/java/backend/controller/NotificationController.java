package backend.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import backend.dto.NotificationMessage;
import backend.dto.NotificationReadRequest;
import backend.dto.UnreadCountResponse;
import backend.service.NotificationService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    /** All notifications of the logged-in user, the newest first. */
    @GetMapping
    public List<NotificationMessage> getMyNotifications(Principal principal) {
        return notificationService.getMyNotifications(principal.getName());
    }

    @GetMapping("/unread-count")
    public UnreadCountResponse getUnreadCount(Principal principal) {
        return new UnreadCountResponse(notificationService.countUnread(principal.getName()));
    }

    /** Marks one notification of the logged-in user as read or unread. */
    @PutMapping("/{id}/read")
    public NotificationMessage setRead(
            Principal principal,
            @PathVariable Long id,
            @Valid @RequestBody NotificationReadRequest request) {
        return notificationService.setRead(principal.getName(), id, request.read());
    }
}
