package com.phantom.medapp_backend.uploads;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.concurrent.TimeUnit;
import java.util.UUID;
import javax.imageio.ImageIO;

import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.phantom.medapp_backend.exception.ArgumentNotValidException;
import com.phantom.medapp_backend.exception.UserNotFoundException;
import com.phantom.medapp_backend.user.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class StorageService {

    private final UploadProperties properties;
    private final RedisTemplate<String, byte[]> profileImageRedisTemplate;
    private final UserRepository userRepository;

    private static final long MAX_IMAGE_PIXELS = 20_000_000L;
    private static final String REDIS_KEY_PREFIX = "medapp:profile-image:";
    private static final java.util.regex.Pattern SAFE_FILENAME = java.util.regex.Pattern.compile(
            "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\\.(jpg|jpeg|png)"
    );

    public String upload(MultipartFile file, String folder) throws IOException {

        if (file.isEmpty()) {
            throw new ArgumentNotValidException("Empty File");
        }

        if (file.getSize() > 5 * 1024 * 1024) {
            throw new ArgumentNotValidException("Maximum file size is 5MB.");
        }

        if (!"profile".equals(folder)) {
            throw new ArgumentNotValidException("Invalid upload folder.");
        }

        byte[] content = file.getBytes();
        String extension = detectImageExtension(content, file.getContentType());

        String filename = UUID.randomUUID() + "." + extension;

        Path uploadPath = Paths.get(properties.getUploadDir()).toAbsolutePath().normalize();

        Files.createDirectories(uploadPath);

        Path target = uploadPath.resolve(filename);

        Files.copy(new ByteArrayInputStream(content), target, StandardCopyOption.REPLACE_EXISTING);

        return "/uploads/profile/" + filename;
    }

    public byte[] readProfileImage(String filename) throws IOException {
        validateFilename(filename);
        String cacheKey = REDIS_KEY_PREFIX + filename;

        try {
            byte[] cached = profileImageRedisTemplate.opsForValue().get(cacheKey);
            if (cached != null) {
                return cached;
            }
        } catch (RuntimeException ignored) {
            // Redis is an optimization; the local profile directory remains the source of truth.
        }

        Path imagePath = Paths.get(properties.getUploadDir())
                .toAbsolutePath()
                .normalize()
                .resolve(filename)
                .normalize();
        Path imageRoot = Paths.get(properties.getUploadDir()).toAbsolutePath().normalize();
        if (!imagePath.startsWith(imageRoot) || !Files.isRegularFile(imagePath)) {
            throw new UserNotFoundException("Profile image not found");
        }

        byte[] content = Files.readAllBytes(imagePath);
        try {
            profileImageRedisTemplate.opsForValue().set(cacheKey, content, 7, TimeUnit.DAYS);
        } catch (RuntimeException ignored) {
            // Serve the file even when Redis is temporarily unavailable.
        }
        return content;
    }

    public void deleteProfileImageIfUnused(String filename) throws IOException {
        validateFilename(filename);
        if (userRepository.existsByPhotoUrlEndingWith(filename)) {
            return;
        }

        Path imageRoot = Paths.get(properties.getUploadDir()).toAbsolutePath().normalize();
        Path imagePath = imageRoot.resolve(filename).normalize();
        if (imagePath.startsWith(imageRoot)) {
            Files.deleteIfExists(imagePath);
        }

        try {
            profileImageRedisTemplate.delete(REDIS_KEY_PREFIX + filename);
        } catch (RuntimeException ignored) {
            // The key expires automatically if Redis is unavailable during cleanup.
        }
    }

    public String contentTypeFor(String filename) {
        validateFilename(filename);
        return filename.endsWith(".png") ? "image/png" : "image/jpeg";
    }

    private void validateFilename(String filename) {
        if (filename == null || !SAFE_FILENAME.matcher(filename).matches()) {
            throw new ArgumentNotValidException("Invalid profile image name.");
        }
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
