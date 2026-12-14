package backend.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import backend.dto.NotificationMessage;
import backend.dto.UnreadCountResponse;
import backend.service.NotificationService;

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
}
