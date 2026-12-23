package backend.dto;

import java.time.LocalDateTime;

import backend.entity.Notification;

/** The notification as it is sent to the client over the WebSocket connection. */
public record NotificationMessage(Long id, String type, String message, LocalDateTime createdAt, boolean read,
        Long targetId) {

    public static NotificationMessage from(Notification notification) {
        return new NotificationMessage(
                notification.getId(),
                notification.getType().name(),
                notification.getMessage(),
                notification.getCreatedAt(),
                notification.isRead(),
                notification.getTargetId());
    }

    public String toJson() {
        return "{\"id\":" + id
                + ",\"type\":\"" + escape(type) + "\""
                + ",\"message\":\"" + escape(message) + "\""
                + ",\"createdAt\":\"" + createdAt + "\""
                + ",\"read\":" + read
                + ",\"targetId\":" + targetId + "}";
    }

    static String escape(String value) {
        StringBuilder result = new StringBuilder();

        for (char c : value.toCharArray()) {
            switch (c) {
                case '"' -> result.append("\\\"");
                case '\\' -> result.append("\\\\");
                case '\n' -> result.append("\\n");
                case '\r' -> result.append("\\r");
                case '\t' -> result.append("\\t");
                default -> {
                    if (c < 0x20) {
                        result.append(String.format("\\u%04x", (int) c));
                    } else {
                        result.append(c);
                    }
                }
            }
        }

        return result.toString();
    }
}
