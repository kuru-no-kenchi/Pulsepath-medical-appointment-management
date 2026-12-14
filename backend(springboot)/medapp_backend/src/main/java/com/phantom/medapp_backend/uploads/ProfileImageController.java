package com.phantom.medapp_backend.uploads;

import java.io.IOException;
import java.util.concurrent.TimeUnit;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/uploads/profile")
@RequiredArgsConstructor
public class ProfileImageController {

    private final StorageService storageService;

    @GetMapping("/{filename}")
    public ResponseEntity<byte[]> getProfileImage(@PathVariable String filename) throws IOException {
        byte[] content = storageService.readProfileImage(filename);
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(storageService.contentTypeFor(filename)))
                .cacheControl(CacheControl.maxAge(365, TimeUnit.DAYS).cachePublic())
                .header(HttpHeaders.CONTENT_LENGTH, Integer.toString(content.length)).body(content);
    }
}
