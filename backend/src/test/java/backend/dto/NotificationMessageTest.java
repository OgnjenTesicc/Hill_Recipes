package backend.dto;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

public class NotificationMessageTest {

    @Test
    public void escapeHandlesQuotesBackslashesAndNewLines() {
        assertEquals("a\\\"b\\\\c\\nd", NotificationMessage.escape("a\"b\\c\nd"));
    }

    @Test
    public void escapeKeepsSerbianLettersAndEscapesControlCharacters() {
        assertEquals("čćžšđ\\u0001", NotificationMessage.escape("čćžšđ\u0001"));
    }
}
