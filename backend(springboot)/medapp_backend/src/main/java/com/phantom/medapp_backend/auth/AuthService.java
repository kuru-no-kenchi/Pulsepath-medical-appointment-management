package com.phantom.medapp_backend.auth;

import java.time.Duration;
import java.time.LocalDateTime;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.phantom.medapp_backend.auditlog.AuditLogAction;
import com.phantom.medapp_backend.auditlog.AuditLogService;
import com.phantom.medapp_backend.auth.dto.AuthResponse;
import com.phantom.medapp_backend.config.JwtService;
import com.phantom.medapp_backend.exception.MissingCredentialsException;
import com.phantom.medapp_backend.exception.ArgumentNotValidException;
import com.phantom.medapp_backend.exception.UserNotFoundException;
import com.phantom.medapp_backend.exception.WrongPasswordException;
import com.phantom.medapp_backend.patient.Patient;
import com.phantom.medapp_backend.patient.PatientRepository;
import com.phantom.medapp_backend.token.RefreshToken;
import com.phantom.medapp_backend.token.RefreshTokenService;
import com.phantom.medapp_backend.user.Role;
import com.phantom.medapp_backend.user.User;
import com.phantom.medapp_backend.user.UserRepository;
import com.phantom.medapp_backend.user.dto.ResetPasswordRequest;
import com.phantom.medapp_backend.email.*;


import jakarta.servlet.http.HttpServletRequest;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final PatientRepository patientRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final AuditLogService auditLogService;
    private final EmailService emailService;
    private final EmailTemplateService emailTemplateService;

    @Value("${app.frontend-url:http://localhost:3000}")
    private String frontendUrl;

    public void register(RegisterRequest request) {
        if (request.email == null || request.password == null) {
            throw new MissingCredentialsException("Credentials are missing");
        }
        if (userRepository.existsByEmail(request.email)) {
            throw new RuntimeException("Email already exists");
        }
        User user = User.builder().firstName(request.firstName).lastName(request.lastName).email(request.email)
                .password(passwordEncoder.encode(request.password)).phone(request.phone).role(Role.PATIENT).build();

        userRepository.save(user);
        Patient patient = Patient.builder().user(user).build();
        patientRepository.save(patient);
        auditLogService.log(user, AuditLogAction.REGISTER, "USER", user.getId(),
                user.getFullName() + "has registered for the first time to this application");
    }

    public ResponseEntity<AuthResponse> login(LoginRequest request, HttpServletRequest servletRequest) {
        if (request.email == null || request.password == null) {
            throw new MissingCredentialsException("Credentials are missing");
        }
        User user = userRepository.findUserByEmail(request.email)
                .orElseThrow(() -> new UserNotFoundException("User not found"));
        if (!passwordEncoder.matches(request.password, user.getPassword())) {
            throw new WrongPasswordException("Email or password are not correct");
        }
        String accessToken = jwtService.generateToken(user);

        RefreshToken refreshToken = refreshTokenService.createRefreshToken(user, request.rememberMe);
        ResponseCookie cookie = createRefreshCookie(refreshToken, servletRequest.isSecure());
        auditLogService.log(user, AuditLogAction.LOGIN, "USER", user.getId(), user.getFullName() + "loged in");
        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, cookie.toString()).body(new AuthResponse(accessToken,
                user.getEmail(), user.getRole().name(), user.getFirstName(), user.getLastName()));
    }

    @Transactional
    public void logout(HttpServletRequest request) {

        String refreshToken = extractRefreshToken(request);

        if (refreshToken != null) {

            refreshTokenService.revoke(refreshToken);
        }
    }

    public static String extractRefreshToken(HttpServletRequest request) {
        if (request.getCookies() == null) {
            return null;
        }
        for (var cookie : request.getCookies()) {
            if ("refreshToken".equals(cookie.getName()) && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                return cookie.getValue();
            }
        }
        return null;
    }

    public static ResponseCookie createRefreshCookie(RefreshToken refreshToken, boolean secure) {
        ResponseCookie.ResponseCookieBuilder cookie = ResponseCookie.from("refreshToken", refreshToken.getToken())
                .httpOnly(true)
                .secure(secure)
                .sameSite(secure ? "None" : "Lax")
                .path("/");

        if (refreshToken.isRememberMe()) {
            Duration remaining = Duration.between(Instant.now(), refreshToken.getExpiresAt());
            cookie.maxAge(remaining.isNegative() ? Duration.ZERO : remaining);
        }
        return cookie.build();
    }

    public static ResponseCookie clearRefreshCookie(boolean secure) {
        return ResponseCookie.from("refreshToken", "").httpOnly(true).secure(secure)
                .sameSite(secure ? "None" : "Lax").path("/")
                .maxAge(Duration.ZERO).build();
    }

    @Transactional
    public void requestPasswordReset(String email) {
        userRepository.findUserByEmail(email.trim()).ifPresent(user -> {
            String rawToken = generateResetToken();
            user.setResetToken(sha256(rawToken));
            user.setResetTokenExpiry(LocalDateTime.now().plusMinutes(15));
            userRepository.save(user);

            String resetUrl = frontendUrl.replaceAll("/+$", "")
                    + "/reset-password#token=" + rawToken;
            try {
                emailService.sendHtmlEmail(
                        user.getEmail(),
                        "Reset your PulsePath password",
                        emailTemplateService.passwordResetLink(resetUrl)
                );
            } catch (RuntimeException exception) {
                // Keep the endpoint response identical for known and unknown accounts.
                log.warn("Unable to send password reset email ({}).", exception.getClass().getSimpleName());
            }
        });
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new ArgumentNotValidException("Passwords do not match");
        }

        User user = userRepository
                .findValidResetTokenForUpdate(sha256(request.getToken()), LocalDateTime.now())
                .orElseThrow(() -> new ArgumentNotValidException("Invalid or expired reset link"));

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setResetToken(null);
        user.setResetTokenExpiry(null);
        userRepository.save(user);
        refreshTokenService.revokeAll(user);
        auditLogService.log(user, AuditLogAction.PASSWORD_CHANGE, "USER", user.getId(),
                "Password reset completed");
    }

    private String generateResetToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String sha256(String value) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is unavailable", e);
        }
    }
}
