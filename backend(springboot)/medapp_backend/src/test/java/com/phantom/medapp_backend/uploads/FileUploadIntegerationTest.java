package com.phantom.medapp_backend.uploads;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import javax.imageio.ImageIO;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.phantom.medapp_backend.support.IntegrationTestSupport;
import com.phantom.medapp_backend.uploads.dto.UploadResponse;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class FileUploadIntegrationTest extends IntegrationTestSupport{
    
    @Autowired
    private UploadProperties properties;

    @Test
    void shouldUploadValidImage() throws Exception {

        createTestAdmin(
                "upload.admin@test.com",
                "Password123!"
        );

        String token = loginAndGetAccessToken(
                "upload.admin@test.com",
                "Password123!"
        );

        byte[] imageContent = jpegBytes();

        MockMultipartFile file = new MockMultipartFile(
                "file",
                "profile.jpg",
                "image/jpeg",
                imageContent
        );

        mockMvc.perform(
                multipart("/upload/profile")
                .header(
                                "Authorization",
                                "Bearer " + token
                        )
                        .file(file)
        )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").exists())
                .andExpect(jsonPath("$.url").value(
                        org.hamcrest.Matchers.containsString(
                                "/uploads/profile/"
                        )
                ));
    }

    @Test
    void shouldUploadValidImageAndStoreIt() throws Exception {

        createTestAdmin(
                "upload1.admin@test.com",
                "Password123!"
        );

        String token = loginAndGetAccessToken(
                "upload1.admin@test.com",
                "Password123!"
        );

        MockMultipartFile file = new MockMultipartFile(
                "file",
                "profile.jpg",
                "image/jpeg",
                jpegBytes()
        );

        String response = mockMvc.perform(
                multipart("/upload/profile")
                .header(
                                "Authorization",
                                "Bearer " + token
                        )
                        .file(file)
        )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").exists())
                .andReturn()
                .getResponse()
                .getContentAsString();


        UploadResponse uploadResponse
                = objectMapper.readValue(
                        response,
                        UploadResponse.class
                );

        String url = uploadResponse.url();

        assertTrue(
                url.contains("/uploads/profile/")
        );

        String filename = url.substring(
                url.lastIndexOf("/") + 1
        );

        Path storedFile = Paths.get(
                properties.getUploadDir(),
                filename
        );

        assertTrue(Files.exists(storedFile));
    }

    @Test
    void shouldRejectEmptyFile() throws Exception {

        createTestAdmin(
                "upload2.admin@test.com",
                "Password123!"
        );

        String token = loginAndGetAccessToken(
                "upload2.admin@test.com",
                "Password123!"
        );

        MockMultipartFile file = new MockMultipartFile(
                "file",
                "empty.jpg",
                "image/jpeg",
                new byte[0]
        );

        mockMvc.perform(
                multipart("/upload/profile")
                .header(
                                "Authorization",
                                "Bearer " + token
                        )
                        .file(file)
        )
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldRejectUnsupportedFileType() throws Exception {
        createTestAdmin(
                "upload3.admin@test.com",
                "Password123!"
        );

        String token = loginAndGetAccessToken(
                "upload3.admin@test.com",
                "Password123!"
        );

        MockMultipartFile file = new MockMultipartFile(
                "file",
                "malicious.exe",
                "application/x-msdownload",
                "malicious-content".getBytes()
        );

        mockMvc.perform(
                multipart("/upload/profile")
                .header(
                                "Authorization",
                                "Bearer " + token
                        )
                        .file(file)
        )
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldRejectImageWithSpoofedContentType() throws Exception {
        createTestAdmin("upload.spoof@test.com", "Password123!");
        String token = loginAndGetAccessToken("upload.spoof@test.com", "Password123!");
        MockMultipartFile file = new MockMultipartFile(
                "file", "fake.jpg", "image/jpeg", "not-an-image".getBytes()
        );

        mockMvc.perform(multipart("/upload/profile")
                        .header("Authorization", "Bearer " + token)
                        .file(file))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldAcceptValidPngImage() throws Exception {
        createTestAdmin("upload.png@test.com", "Password123!");
        String token = loginAndGetAccessToken("upload.png@test.com", "Password123!");
        MockMultipartFile file = new MockMultipartFile(
                "file", "profile.png", "image/png", pngBytes()
        );

        mockMvc.perform(multipart("/upload/profile")
                        .header("Authorization", "Bearer " + token)
                        .file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").value(
                        org.hamcrest.Matchers.endsWith(".png")
                ));
    }

    @Test
    void shouldRejectFileLargerThan5MB() throws Exception {

        createTestAdmin(
                "upload4.admin@test.com",
                "Password123!"
        );

        String token = loginAndGetAccessToken(
                "upload4.admin@test.com",
                "Password123!"
        );

        byte[] largeFile
                = new byte[(5 * 1024 * 1024) + 1];

        MockMultipartFile file = new MockMultipartFile(
                "file",
                "large.jpg",
                "image/jpeg",
                largeFile
        );

        mockMvc.perform(
                multipart("/upload/profile")
                .header(
                                "Authorization",
                                "Bearer " + token
                        )
                        .file(file)
        )
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldAcceptFileExactly5MB() throws Exception {
        createTestAdmin(
                "upload5.admin@test.com",
                "Password123!"
        );

        String token = loginAndGetAccessToken(
                "upload5.admin@test.com",
                "Password123!"
        );

        byte[] content
                = paddedJpegBytes(5 * 1024 * 1024);

        MockMultipartFile file = new MockMultipartFile(
                "file",
                "exact-size.jpg",
                "image/jpeg",
                content
        );

        mockMvc.perform(
                multipart("/upload/profile")
                .header(
                                "Authorization",
                                "Bearer " + token
                        )
                        .file(file)
        )
                .andExpect(status().isOk());
    }

    @Test
    void shouldGenerateSafeFilename() throws Exception {

        createTestAdmin(
                "upload6.admin@test.com",
                "Password123!"
        );

        String token = loginAndGetAccessToken(
                "upload6.admin@test.com",
                "Password123!"
        );

        String originalFilename
                = "../../malicious-profile.jpg";

        MockMultipartFile file = new MockMultipartFile(
                "file",
                originalFilename,
                "image/jpeg",
                jpegBytes()
        );

        String response = mockMvc.perform(
                multipart("/upload/profile")
                .header(
                                "Authorization",
                                "Bearer " + token
                        )
                        .file(file)
        )
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        assertFalse(
                response.contains("malicious-profile")
        );

        assertFalse(
                response.contains("..")
        );
    }

    @Test
    void shouldServeUploadedImageWithCacheHeaders() throws Exception {
        createTestAdmin("image.read@test.com", "Password123!");
        String token = loginAndGetAccessToken("image.read@test.com", "Password123!");
        MockMultipartFile file = new MockMultipartFile(
                "file", "profile.jpg", "image/jpeg", jpegBytes()
        );

        String response = mockMvc.perform(multipart("/upload/profile")
                        .header("Authorization", "Bearer " + token)
                        .file(file))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        UploadResponse uploaded = objectMapper.readValue(response, UploadResponse.class);

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(uploaded.url()))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content()
                        .contentType("image/jpeg"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header()
                        .string("Cache-Control", org.hamcrest.Matchers.containsString("max-age=31536000")));
    }

    @Test
    void shouldRequireAuthenticationForUpload() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file", "profile.jpg", "image/jpeg", jpegBytes()
        );

        mockMvc.perform(multipart("/upload/profile").file(file))
                .andExpect(status().isUnauthorized());
    }

    private static byte[] jpegBytes() throws Exception {
        return imageBytes("jpeg");
    }

    private static byte[] pngBytes() throws Exception {
        return imageBytes("png");
    }

    private static byte[] imageBytes(String format) throws Exception {
        BufferedImage image = new BufferedImage(1, 1, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(image, format, output);
        return output.toByteArray();
    }

    private static byte[] paddedJpegBytes(int size) throws Exception {
        byte[] jpeg = jpegBytes();
        byte[] padded = new byte[size];
        System.arraycopy(jpeg, 0, padded, 0, jpeg.length);
        return padded;
    }
}
