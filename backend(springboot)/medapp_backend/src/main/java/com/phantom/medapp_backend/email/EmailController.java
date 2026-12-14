package com.phantom.medapp_backend.email;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dev/email")

public class EmailController {

    private final EmailService emailService;

    public EmailController(EmailService emailService) {
        this.emailService = emailService;
    }

    @PostMapping("/send-mail")
    public ResponseEntity<String> testEmail(@RequestParam String recipient) {
        emailService.sendSimpleEmail(recipient, "PulsePAth SMTP", "Your Pulspath email service is working!");

        return ResponseEntity.ok("Email sent successfully");
    }
}
