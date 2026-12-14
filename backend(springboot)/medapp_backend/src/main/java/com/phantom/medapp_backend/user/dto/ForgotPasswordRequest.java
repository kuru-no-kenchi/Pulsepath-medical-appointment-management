package com.phantom.medapp_backend.user.dto;

public record ForgotPasswordRequest(
        @jakarta.validation.constraints.NotBlank
        @jakarta.validation.constraints.Email
        String email
) {}
