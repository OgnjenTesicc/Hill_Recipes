package backend.websocket;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.net.URI;
import java.util.HashMap;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.web.socket.WebSocketHandler;

import backend.service.JwtService;
import io.jsonwebtoken.JwtException;

@ExtendWith(MockitoExtension.class)
public class JwtHandshakeInterceptorTest {

    @Mock
    private JwtService jwtService;

    @Mock
    private ServerHttpResponse response;

    @Mock
    private WebSocketHandler handler;

    @InjectMocks
    private JwtHandshakeInterceptor interceptor;

    private ServerHttpRequest requestWith(String address) {
        ServerHttpRequest request = mock(ServerHttpRequest.class);
        when(request.getURI()).thenReturn(URI.create(address));
        return request;
    }

    @Test
    public void validTokenAcceptsConnectionAndStoresUsername() {
        when(jwtService.getUsernameFromToken("abc")).thenReturn("marko");
        Map<String, Object> attributes = new HashMap<>();

        boolean accepted = interceptor.beforeHandshake(
                requestWith("ws://localhost:8080/ws/notifications?token=abc"), response, handler, attributes);

        assertTrue(accepted);
        assertEquals("marko", attributes.get(JwtHandshakeInterceptor.USERNAME_ATTRIBUTE));
    }

    @Test
    public void missingTokenRejectsConnection() {
        Map<String, Object> attributes = new HashMap<>();

        boolean accepted = interceptor.beforeHandshake(
                requestWith("ws://localhost:8080/ws/notifications"), response, handler, attributes);

        assertFalse(accepted);
        verify(response).setStatusCode(HttpStatus.UNAUTHORIZED);
    }

    @Test
    public void invalidTokenRejectsConnection() {
        when(jwtService.getUsernameFromToken("lose")).thenThrow(new JwtException("invalid"));
        Map<String, Object> attributes = new HashMap<>();

        boolean accepted = interceptor.beforeHandshake(
                requestWith("ws://localhost:8080/ws/notifications?token=lose"), response, handler, attributes);

        assertFalse(accepted);
        verify(response).setStatusCode(HttpStatus.UNAUTHORIZED);
    }
}
