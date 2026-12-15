
package backend.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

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
public class RecipeVideoService {

    private static final long MAX_FILE_SIZE =
            50 * 1024 * 1024;

    private static final Logger logger =
            LoggerFactory.getLogger(RecipeVideoService.class);

    private final Path uploadDirectory;

    public RecipeVideoService(
            @Value("${app.upload.recipe-videos-dir}")
            String uploadDirectory) {

        this.uploadDirectory = Paths.get(uploadDirectory)
                .toAbsolutePath()
                .normalize();
    }

    public String saveVideo(MultipartFile file) {

        validateVideo(file);

        String filename = UUID.randomUUID() + ".mp4";

        Path destination = uploadDirectory.resolve(filename);

        try {

            Files.createDirectories(uploadDirectory);

            try (var input = file.getInputStream()) {
                Files.copy(input, destination);
            }

            return filename;

        } catch (IOException e) {

            deleteVideo(filename);

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Čuvanje videa recepta nije uspelo.");
        }
    }

    private void validateVideo(MultipartFile file) {

        if (file == null || file.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Izabrani video je prazan.");
        }

        if (file.getSize() > MAX_FILE_SIZE) {

            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE,
                    "Veličina videa ne sme biti veća od 50 MB.");
        }

        if (!"video/mp4".equals(file.getContentType())) {

            throw new ResponseStatusException(
                    HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                    "Dozvoljen je samo MP4 video format.");
        }

        try (var input = file.getInputStream()) {

            byte[] header = input.readNBytes(12);

            boolean validHeader =
                    header.length == 12
                    && header[4] == 'f'
                    && header[5] == 't'
                    && header[6] == 'y'
                    && header[7] == 'p';

            if (!validHeader) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Sadržaj videa nije ispravan.");
            }

        } catch (IOException e) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Sadržaj videa nije moguće pročitati.");
        }
    }

    public Resource loadVideo(String filename) {

        if (filename == null
                || !filename.matches("[a-f0-9-]{36}\\.mp4")) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Video recepta nije pronađen.");
        }

        try {

            Path videoPath = uploadDirectory
                    .resolve(filename)
                    .normalize();

            Resource resource = new UrlResource(
                    videoPath.toUri());

            if (!videoPath.startsWith(uploadDirectory)
                    || !resource.exists()
                    || !resource.isReadable()
                    || !Files.isRegularFile(videoPath)) {

                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Video recepta nije pronađen.");
            }

            return resource;

        } catch (IOException e) {

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Učitavanje videa recepta nije uspelo.");
        }
    }

    public void deleteVideo(String filename) {

        if (filename == null
                || !filename.matches("[a-f0-9-]{36}\\.mp4")) {

            return;
        }

        try {

            Files.deleteIfExists(
                    uploadDirectory.resolve(filename));

        } catch (IOException e) {

            logger.warn(
                    "Failed to delete recipe video: {}",
                    filename,
                    e);
        }
    }
}
