package backend.service;

import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Iterator;
import java.util.UUID;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class RecipeImageService {

    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024;
    private static final long MAX_PIXELS = 20_000_000;

    private static final Logger logger =
            LoggerFactory.getLogger(RecipeImageService.class);

    private final Path uploadDirectory;

    public RecipeImageService(
            @Value("${app.upload.recipe-images-dir}") String uploadDirectory) {

        this.uploadDirectory = Paths.get(uploadDirectory)
                .toAbsolutePath()
                .normalize();
    }

    public String saveImage(MultipartFile file) {

        validateImage(file);

        String format = "image/png".equals(file.getContentType())
                ? "png" : "jpg";

        String filename = UUID.randomUUID() + "." + format;

        Path destination = uploadDirectory.resolve(filename);

        try {
            Files.createDirectories(uploadDirectory);

            BufferedImage image;

            try (var input = file.getInputStream()) {
                image = ImageIO.read(input);
            }

            if (image == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Sadržaj slike nije ispravan.");
            }

            if (!ImageIO.write(image, format, destination.toFile())) {
                throw new IOException("Image encoding failed");
            }

            return filename;

        } catch (IOException e) {
            deleteImage(filename);

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Čuvanje slike recepta nije uspelo.");
        }
    }

    private void validateImage(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Glavna fotografija je obavezna.");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE,
                    "Veličina slike ne sme biti veća od 5 MB.");
        }

        String contentType = file.getContentType();

        if (!"image/jpeg".equals(contentType)
                && !"image/png".equals(contentType)) {

            throw new ResponseStatusException(
                    HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                    "Dozvoljene su samo JPEG i PNG slike.");
        }

        try (var input = file.getInputStream();
             ImageInputStream imageInput =
                     ImageIO.createImageInputStream(input)) {

            if (imageInput == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Sadržaj slike nije ispravan.");
            }

            Iterator<ImageReader> readers =
                    ImageIO.getImageReaders(imageInput);

            if (!readers.hasNext()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Sadržaj slike nije ispravan.");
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
                            "Sadržaj slike ne odgovara njenom tipu.");
                }

                long pixels = (long) reader.getWidth(0)
                        * reader.getHeight(0);

                if (pixels > MAX_PIXELS) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Dimenzije slike su prevelike.");
                }

                reader.read(0);

            } finally {
                reader.dispose();
            }

        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Sadržaj slike nije ispravan.");
        }
    }

    public Resource loadImage(String filename) {

        if (filename == null
                || !filename.matches("[a-f0-9-]{36}\\.(jpg|png)")) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Slika recepta nije pronađena.");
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
                        "Slika recepta nije pronađena.");
            }

            return resource;

        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Učitavanje slike recepta nije uspelo.");
        }
    }

    public void deleteImage(String filename) {

        if (filename == null
                || !filename.matches("[a-f0-9-]{36}\\.(jpg|png)")) {
            return;
        }

        try {
            Files.deleteIfExists(uploadDirectory.resolve(filename));

        } catch (IOException e) {
            logger.warn("Failed to delete recipe image: {}", filename, e);
        }
    }
}