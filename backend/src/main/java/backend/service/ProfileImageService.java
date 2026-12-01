package backend.service;

import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Iterator;
import java.util.UUID;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class ProfileImageService {

    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024;
    private static final long MAX_PIXELS = 20_000_000;

    private final Path uploadDirectory;

    private static final Logger logger =
            LoggerFactory.getLogger(ProfileImageService.class);

    public ProfileImageService(
            @Value("${app.upload.profile-images-dir}") String uploadDirectory) {

        this.uploadDirectory = Paths.get(uploadDirectory)
                .toAbsolutePath()
                .normalize();
    }

    public String saveImage(MultipartFile file) {

        validateImage(file);

        String format = file.getContentType().equals("image/png")
                ? "png" : "jpg";

        String filename = UUID.randomUUID() + "." + format;
        Path destination = uploadDirectory.resolve(filename);

        try {
            Files.createDirectories(uploadDirectory);

            try (InputStream input = file.getInputStream()) {
                BufferedImage image = ImageIO.read(input);

                if (image == null) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Invalid image content");
                }

                if (!ImageIO.write(image, format, destination.toFile())) {
                    throw new IOException("Image could not be encoded");
                }
            }

            return filename;

        } catch (IOException e) {
            deleteImage(filename);
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to save profile image");
        }
    }

    public Resource loadImage(String filename) {

        if (filename == null ||
                !filename.matches("[a-f0-9-]{36}\\.(jpg|png)")) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Profile image not found");
        }

        try {
            Path imagePath = uploadDirectory.resolve(filename).normalize();

            Resource resource = new UrlResource(imagePath.toUri());

            if (!imagePath.startsWith(uploadDirectory)
                    || !resource.exists()
                    || !resource.isReadable()
                    || !Files.isRegularFile(imagePath)) {

                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Profile image not found");
            }

            return resource;

        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to load profile image");
        }
    }

    private void validateImage(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Image file is empty");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE,
                    "Image size must not exceed 5 MB");
        }

        String contentType = file.getContentType();

        if (!"image/jpeg".equals(contentType)
                && !"image/png".equals(contentType)) {

            throw new ResponseStatusException(
                    HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                    "Only JPEG and PNG images are allowed");
        }

        try (InputStream input = file.getInputStream();
                ImageInputStream imageInput =
                        ImageIO.createImageInputStream(input)) {

            if (imageInput == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid image content");
            }

            Iterator<ImageReader> readers =
                    ImageIO.getImageReaders(imageInput);

            if (!readers.hasNext()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid image content");
            }

            ImageReader reader = readers.next();

            try {
                reader.setInput(imageInput);

                String format = reader.getFormatName();

                boolean validFormat =
                        ("image/jpeg".equals(contentType)
                                && "JPEG".equalsIgnoreCase(format))
                        || ("image/png".equals(contentType)
                                && "PNG".equalsIgnoreCase(format));

                if (!validFormat) {
                    throw new ResponseStatusException(
                            HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                            "Image content does not match its type");
                }

                long pixels = (long) reader.getWidth(0)
                        * reader.getHeight(0);

                if (pixels > MAX_PIXELS) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Image dimensions are too large");
                }

                reader.read(0);

            } finally {
                reader.dispose();
            }

        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid image content");
        }
    }

    public void deleteImage(String filename) {

        if (filename == null ||
                !filename.matches("[a-f0-9-]{36}\\.(jpg|png)")) {
            return;
        }

        try {
            Files.deleteIfExists(uploadDirectory.resolve(filename));
        } catch (IOException e) {
            logger.warn("Failed to delete profile image: {}", filename, e);
        }
    }
}
