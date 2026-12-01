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
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

public class ProfileImageServiceTest {

	@TempDir
	Path tempDirectory;

	private ProfileImageService profileImageService;

	@BeforeEach
	public void setUp() {
		profileImageService = new ProfileImageService(tempDirectory.toString());
	}

	private MockMultipartFile createImage(String format, String contentType) throws IOException {

		BufferedImage image = new BufferedImage(100, 100, BufferedImage.TYPE_INT_RGB);

		ByteArrayOutputStream output = new ByteArrayOutputStream();

		ImageIO.write(image, format, output);

		return new MockMultipartFile("image", "test." + format, contentType, output.toByteArray());
	}

	@Test
	public void savePngImageSuccessfully() throws IOException {

		MockMultipartFile image = createImage("png", "image/png");

		String filename = profileImageService.saveImage(image);

		assertNotNull(filename);
		assertTrue(filename.endsWith(".png"));
		assertTrue(Files.exists(tempDirectory.resolve(filename)));
	}

	@Test
	public void saveJpegImageSuccessfully() throws IOException {

		MockMultipartFile image = createImage("jpg", "image/jpeg");

		String filename = profileImageService.saveImage(image);

		assertNotNull(filename);
		assertTrue(filename.endsWith(".jpg"));
		assertTrue(Files.exists(tempDirectory.resolve(filename)));
	}

	@Test
	public void rejectEmptyImage() {

		MockMultipartFile image = new MockMultipartFile("image", "empty.png", "image/png", new byte[0]);

		ResponseStatusException exception = assertThrows(ResponseStatusException.class,
				() -> profileImageService.saveImage(image));

		assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
	}

	@Test
	public void rejectUnsupportedFileType() {

		MockMultipartFile file = new MockMultipartFile("image", "test.txt", "text/plain", "Not an image".getBytes());

		ResponseStatusException exception = assertThrows(ResponseStatusException.class,
				() -> profileImageService.saveImage(file));

		assertEquals(HttpStatus.UNSUPPORTED_MEDIA_TYPE, exception.getStatusCode());
	}

	@Test
	public void rejectOversizedImage() {

		byte[] content = new byte[5 * 1024 * 1024 + 1];

		MockMultipartFile image = new MockMultipartFile("image", "large.png", "image/png", content);

		ResponseStatusException exception = assertThrows(ResponseStatusException.class,
				() -> profileImageService.saveImage(image));

		assertEquals(HttpStatus.PAYLOAD_TOO_LARGE, exception.getStatusCode());
	}

	@Test
	public void rejectFakeImage() {

		MockMultipartFile image = new MockMultipartFile("image", "fake.png", "image/png",
				"This is not a real image".getBytes());

		ResponseStatusException exception = assertThrows(ResponseStatusException.class,
				() -> profileImageService.saveImage(image));

		assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
	}

	@Test
	public void rejectMismatchedImageType() throws IOException {

		MockMultipartFile image = createImage("png", "image/jpeg");

		ResponseStatusException exception = assertThrows(ResponseStatusException.class,
				() -> profileImageService.saveImage(image));

		assertEquals(HttpStatus.UNSUPPORTED_MEDIA_TYPE, exception.getStatusCode());
	}

	@Test
	public void loadImageSuccessfully() throws IOException {

		MockMultipartFile image = createImage("png", "image/png");

		String filename = profileImageService.saveImage(image);

		Resource resource = profileImageService.loadImage(filename);

		assertTrue(resource.exists());
		assertTrue(resource.isReadable());
		assertEquals(filename, resource.getFilename());
	}

	@Test
	public void rejectNonExistingImage() {

		ResponseStatusException exception = assertThrows(ResponseStatusException.class,
				() -> profileImageService.loadImage("550e8400-e29b-41d4-a716-446655440000.png"));

		assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
	}

	@Test
	public void rejectInvalidImagePath() {

		ResponseStatusException exception = assertThrows(ResponseStatusException.class,
				() -> profileImageService.loadImage("../test.png"));

		assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
	}

	@Test
	public void deleteImageSuccessfully() throws IOException {

		MockMultipartFile image = createImage("png", "image/png");

		String filename = profileImageService.saveImage(image);

		profileImageService.deleteImage(filename);

		assertFalse(Files.exists(tempDirectory.resolve(filename)));
	}
}