package backend.service;

import static org.junit.jupiter.api.Assertions.*;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

public class RecipeImageServiceTest {

    @TempDir
    Path uploadDirectory;

    private RecipeImageService recipeImageService;

    @BeforeEach
    public void setUp() {

        recipeImageService = new RecipeImageService(
                uploadDirectory.toString());
    }

    private MockMultipartFile createValidImage(
            String format, String contentType) throws IOException {

        BufferedImage image = new BufferedImage(
                10, 10, BufferedImage.TYPE_INT_RGB);

        ByteArrayOutputStream output =
                new ByteArrayOutputStream();

        ImageIO.write(image, format, output);

        return new MockMultipartFile(
                "image",
                "recipe." + format,
                contentType,
                output.toByteArray());
    }

    @Test
    public void saveValidPngImage() throws IOException {

        MockMultipartFile image =
                createValidImage("png", "image/png");

        String filename = recipeImageService.saveImage(image);

        assertTrue(filename.endsWith(".png"));
        assertTrue(Files.exists(
                uploadDirectory.resolve(filename)));
    }

    @Test
    public void saveValidJpegImage() throws IOException {

        MockMultipartFile image =
                createValidImage("jpg", "image/jpeg");

        String filename = recipeImageService.saveImage(image);

        assertTrue(filename.endsWith(".jpg"));
        assertTrue(Files.exists(
                uploadDirectory.resolve(filename)));
    }

    @Test
    public void rejectMissingImage() {

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeImageService.saveImage(null));

        assertEquals(HttpStatus.BAD_REQUEST,
                exception.getStatusCode());
    }

    @Test
    public void rejectEmptyImage() {

        MockMultipartFile image = new MockMultipartFile(
                "image", "empty.png", "image/png", new byte[0]);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeImageService.saveImage(image));

        assertEquals(HttpStatus.BAD_REQUEST,
                exception.getStatusCode());
    }

    @Test
    public void rejectUnsupportedImageType() {

        MockMultipartFile image = new MockMultipartFile(
                "image", "recipe.txt", "text/plain",
                new byte[] {1, 2, 3});

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeImageService.saveImage(image));

        assertEquals(HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                exception.getStatusCode());
    }

    @Test
    public void rejectOversizedImage() {

        byte[] content = new byte[5 * 1024 * 1024 + 1];

        MockMultipartFile image = new MockMultipartFile(
                "image", "large.png", "image/png", content);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeImageService.saveImage(image));

        assertEquals(HttpStatus.PAYLOAD_TOO_LARGE,
                exception.getStatusCode());
    }

    @Test
    public void rejectInvalidImageContent() {

        MockMultipartFile image = new MockMultipartFile(
                "image", "fake.png", "image/png",
                new byte[] {1, 2, 3});

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> recipeImageService.saveImage(image));

        assertEquals(HttpStatus.BAD_REQUEST,
                exception.getStatusCode());
    }

    @Test
    public void loadSavedImage() throws IOException {

        MockMultipartFile image =
                createValidImage("png", "image/png");

        String filename = recipeImageService.saveImage(image);

        assertTrue(
                recipeImageService.loadImage(filename).exists());
    }

    @Test
    public void deleteSavedImage() throws IOException {

        MockMultipartFile image =
                createValidImage("png", "image/png");

        String filename = recipeImageService.saveImage(image);

        recipeImageService.deleteImage(filename);

        assertFalse(Files.exists(
                uploadDirectory.resolve(filename)));
    }
}