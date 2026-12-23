package backend.websocket;

import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

/** Keeps the open WebSocket connections of every logged in user (one user can have several tabs). */
@Component
public class NotificationSessions {

    private final Map<String, Set<WebSocketSession>> sessions = new ConcurrentHashMap<>();

    public void add(String username, WebSocketSession session) {
        sessions.computeIfAbsent(username, key -> ConcurrentHashMap.newKeySet()).add(session);
    }

    public void remove(String username, WebSocketSession session) {
        Set<WebSocketSession> userSessions = sessions.get(username);

        if (userSessions != null) {
            userSessions.remove(session);
        }
    }

    /** Sends the text to every open connection of the user and returns how many received it. */
    public int send(String username, String json) {
        Set<WebSocketSession> userSessions = sessions.get(username);

        if (userSessions == null) {
            return 0;
        }

        int sent = 0;

        for (WebSocketSession session : userSessions) {
            if (!session.isOpen()) {
                userSessions.remove(session);
                continue;
            }

            try {
                synchronized (session) {
                    session.sendMessage(new TextMessage(json));
                }
                sent++;
            } catch (IOException e) {
                userSessions.remove(session);
            }
        }

        return sent;
    }
}
