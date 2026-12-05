package backend.websocket;

import java.io.IOException;

import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

/** Registers and removes connections. The client only receives, it does not send messages. */
@Component
public class NotificationWebSocketHandler extends TextWebSocketHandler {

    private final NotificationSessions sessions;

    public NotificationWebSocketHandler(NotificationSessions sessions) {
        this.sessions = sessions;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String username = usernameOf(session);

        if (username == null) {
            session.close(CloseStatus.NOT_ACCEPTABLE);
            return;
        }

        sessions.add(username, session);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        String username = usernameOf(session);

        if (username != null) {
            sessions.remove(username, session);
        }
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) throws Exception {
        try {
            session.close(CloseStatus.SERVER_ERROR);
        } catch (IOException e) {
            // The connection is already closed.
        }
    }

    private String usernameOf(WebSocketSession session) {
        Object username = session.getAttributes().get(JwtHandshakeInterceptor.USERNAME_ATTRIBUTE);
        return username instanceof String value ? value : null;
    }
}
