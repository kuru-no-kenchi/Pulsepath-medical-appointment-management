package com.phantom.medapp_backend.config;

import java.nio.file.Path;
import java.nio.file.Paths;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import com.phantom.medapp_backend.uploads.UploadProperties;

import lombok.RequiredArgsConstructor;

@Configuration
@RequiredArgsConstructor
public class WebConfig implements WebMvcConfigurer {

    private final UploadProperties uploadProperties;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {

        Path uploadPath = Paths.get(uploadProperties.getUploadDir())
                .toAbsolutePath()
                .normalize();

        registry.addResourceHandler("/uploads/profile/**")
                .addResourceLocations(uploadPath.toUri().toString());
    }
}
