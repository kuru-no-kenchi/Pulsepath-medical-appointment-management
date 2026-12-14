package com.phantom.medapp_backend.uploads;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.UUID;
import javax.imageio.ImageIO;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.phantom.medapp_backend.exception.ArgumentNotValidException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class StorageService {

    private final UploadProperties properties;

    private static final long MAX_IMAGE_PIXELS = 20_000_000L;

    public String upload(MultipartFile file, String folder) throws IOException {

        if (file.isEmpty()) {
            throw new ArgumentNotValidException("Empty File");
        }

        if (file.getSize() > 5 * 1024 * 1024) {
            throw new ArgumentNotValidException("Maximum file size is 5MB.");
        }

        if (folder == null || !folder.matches("[A-Za-z0-9_-]{1,50}")) {
            throw new ArgumentNotValidException("Invalid upload folder.");
        }

        byte[] content = file.getBytes();
        String extension = detectImageExtension(content, file.getContentType());

        String filename = UUID.randomUUID() + "." + extension;

        Path uploadRoot = Paths.get(properties.getUploadDir()).toAbsolutePath().normalize();
        Path uploadPath = uploadRoot.resolve(folder).normalize();
        if (!uploadPath.startsWith(uploadRoot)) {
            throw new ArgumentNotValidException("Invalid upload folder.");
        }

        Files.createDirectories(uploadPath);

        Path target = uploadPath.resolve(filename);

        Files.copy(new ByteArrayInputStream(content), target, StandardCopyOption.REPLACE_EXISTING);

        return "/uploads/" + folder + "/" + filename;
    }

    private String detectImageExtension(byte[] content, String declaredContentType) {
        try (var input = ImageIO.createImageInputStream(new ByteArrayInputStream(content))) {
            if (input == null) {
                throw new ArgumentNotValidException("Unsupported image file.");
            }

            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw new ArgumentNotValidException("Unsupported image file.");
            }

            var reader = readers.next();
            try {
                reader.setInput(input, true, true);
                String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                String expectedContentType;
                String extension;
                if (format.equals("jpeg")) {
                    expectedContentType = "image/jpeg";
                    extension = "jpg";
                } else if (format.equals("png")) {
                    expectedContentType = "image/png";
                    extension = "png";
                } else {
                    throw new ArgumentNotValidException("Only JPEG and PNG images are supported.");
                }

                if (!expectedContentType.equalsIgnoreCase(declaredContentType)) {
                    throw new ArgumentNotValidException("Image content does not match its declared type.");
                }

                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width <= 0 || height <= 0 || (long) width * height > MAX_IMAGE_PIXELS) {
                    throw new ArgumentNotValidException("Image dimensions are too large.");
                }

                BufferedImage image = reader.read(0);
                if (image == null) {
                    throw new ArgumentNotValidException("Unsupported image file.");
                }
                image.flush();
                return extension;
            } finally {
                reader.dispose();
            }
        } catch (IOException ex) {
            throw new ArgumentNotValidException("Invalid image file.");
        }
    }
}
