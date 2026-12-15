
package backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

public class RecipeVideoServiceTest {

    @TempDir
    Path uploadDirectory;

    private RecipeVideoService recipeVideoService;

    @BeforeEach
    public void setUp() {

        recipeVideoService = new RecipeVideoService(
                uploadDirectory.toString());
    }

    private byte[] createMp4Header() {

        return new byte[] {
                0, 0, 0, 24,
                'f', 't', 'y', 'p',
                'i', 's', 'o', 'm',
                0, 0, 0, 0,
                'i', 's', 'o', 'm',
                'm', 'p', '4', '2'
        };
    }

    private MockMultipartFile createVideo() {

        return new MockMultipartFile(
                "video",
                "recipe.mp4",
                "video/mp4",
                createMp4Header());
    }

    @Test
    public void saveVideoSuccessfully() throws IOException {

        MockMultipartFile video = createVideo();

        String filename =
                recipeVideoService.saveVideo(video);

        assertTrue(filename.matches(
                "[a-f0-9-]{36}\\.mp4"));

        Path savedFile =
                uploadDirectory.resolve(filename);

        assertTrue(Files.exists(savedFile));

        assertArrayEquals(
                video.getBytes(),
                Files.readAllBytes(savedFile));
    }

    @Test
    public void generateUniqueVideoFilenames() {

        String firstFilename =
                recipeVideoService.saveVideo(createVideo());

        String secondFilename =
                recipeVideoService.saveVideo(createVideo());

        assertNotEquals(firstFilename, secondFilename);

        assertTrue(Files.exists(
                uploadDirectory.resolve(firstFilename)));

        assertTrue(Files.exists(
                uploadDirectory.resolve(secondFilename)));
    }

    @Test
    public void rejectMissingVideo() {

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeVideoService.saveVideo(null));

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode());
    }

    @Test
    public void rejectEmptyVideo() {

        MockMultipartFile video = new MockMultipartFile(
                "video",
                "empty.mp4",
                "video/mp4",
                new byte[0]);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeVideoService.saveVideo(video));

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode());
    }

    @Test
    public void rejectUnsupportedVideoType() {

        MockMultipartFile video = new MockMultipartFile(
                "video",
                "recipe.avi",
                "video/x-msvideo",
                createMp4Header());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeVideoService.saveVideo(video));

        assertEquals(
                HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                exception.getStatusCode());
    }

    @Test
    public void rejectOversizedVideo() {

        MultipartFile video = mock(MultipartFile.class);

        when(video.isEmpty()).thenReturn(false);

        when(video.getSize())
                .thenReturn(50L * 1024 * 1024 + 1);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeVideoService.saveVideo(video));

        assertEquals(
                HttpStatus.PAYLOAD_TOO_LARGE,
                exception.getStatusCode());
    }

    @Test
    public void rejectInvalidVideoHeader() {

        MockMultipartFile video = new MockMultipartFile(
                "video",
                "fake.mp4",
                "video/mp4",
                new byte[24]);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeVideoService.saveVideo(video));

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode());
    }

    @Test
    public void rejectVideoWithIncompleteHeader() {

        MockMultipartFile video = new MockMultipartFile(
                "video",
                "incomplete.mp4",
                "video/mp4",
                new byte[] {1, 2, 3});

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeVideoService.saveVideo(video));

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode());
    }

    @Test
    public void rejectUnreadableVideo() throws IOException {

        MultipartFile video = mock(MultipartFile.class);

        when(video.isEmpty()).thenReturn(false);

        when(video.getSize()).thenReturn(24L);

        when(video.getContentType())
                .thenReturn("video/mp4");

        when(video.getInputStream())
                .thenThrow(new IOException("Read failed"));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeVideoService.saveVideo(video));

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode());
    }

    @Test
    public void loadSavedVideo() throws IOException {

        MockMultipartFile video = createVideo();

        String filename =
                recipeVideoService.saveVideo(video);

        Resource resource =
                recipeVideoService.loadVideo(filename);

        assertTrue(resource.exists());
        assertTrue(resource.isReadable());

        assertEquals(filename, resource.getFilename());

        try (var input = resource.getInputStream()) {

            assertArrayEquals(
                    video.getBytes(),
                    input.readAllBytes());
        }
    }

    @Test
    public void rejectNonExistingVideo() {

        String filename =
                "12345678-1234-1234-1234-123456789012.mp4";

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeVideoService.loadVideo(filename));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());
    }

    @Test
    public void rejectInvalidVideoFilename() {

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeVideoService.loadVideo(
                        "recipe.mp4"));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());
    }

    @Test
    public void rejectPathTraversal() {

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeVideoService.loadVideo(
                        "../recipe.mp4"));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());
    }

    @Test
    public void deleteSavedVideo() {

        String filename =
                recipeVideoService.saveVideo(createVideo());

        Path savedFile =
                uploadDirectory.resolve(filename);

        assertTrue(Files.exists(savedFile));

        recipeVideoService.deleteVideo(filename);

        assertFalse(Files.exists(savedFile));
    }

    @Test
    public void deleteNonExistingVideoWithoutError() {

        String filename =
                "12345678-1234-1234-1234-123456789012.mp4";

        assertDoesNotThrow(
                () -> recipeVideoService.deleteVideo(filename));
    }

    @Test
    public void ignoreInvalidFilenameWhenDeletingVideo() {

        assertDoesNotThrow(
                () -> recipeVideoService.deleteVideo(null));

        assertDoesNotThrow(
                () -> recipeVideoService.deleteVideo(
                        "../recipe.mp4"));
    }

    @Test
    public void shouldNotSaveInvalidVideo() throws IOException {

        MockMultipartFile video = new MockMultipartFile(
                "video",
                "invalid.mp4",
                "video/mp4",
                new byte[] {1, 2, 3});

        assertThrows(
                ResponseStatusException.class,
                () -> recipeVideoService.saveVideo(video));

        try (var files = Files.list(uploadDirectory)) {

            assertEquals(0, files.count());
        }
    }
}
