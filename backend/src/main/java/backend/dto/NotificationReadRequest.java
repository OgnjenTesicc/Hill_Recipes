package backend.dto;

import jakarta.validation.constraints.NotNull;

/** The new status of a notification: true is read, false is unread. */
public record NotificationReadRequest(@NotNull(message = "Status je obavezan") Boolean read) {
}
