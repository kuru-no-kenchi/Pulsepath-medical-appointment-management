package com.phantom.medapp_backend.email;

import org.springframework.stereotype.Service;

@Service
public class EmailTemplateService {

    public String passwordResetLink(String resetUrl) {
        return """
                <!DOCTYPE html>
                <html>
                <body style="margin:0;padding:30px;background:#f8fafc;
                             font-family:Arial,sans-serif;color:#0f172a;">
                    <div style="max-width:520px;margin:auto;background:white;
                                padding:32px;border-radius:12px;">
                        <h2 style="color:#2563eb;">PulsePath</h2>
                        <h3>Password reset request</h3>

                        <p>
                            We received a request to reset your PulsePath password.
                            Use the link below to choose a new password.
                        </p>

                        <p style="margin:28px 0;text-align:center;">
                            <a href="%s" style="display:inline-block;
                               padding:14px 24px;background:#2563eb;color:white;
                               text-decoration:none;border-radius:8px;font-weight:bold;">
                                Reset password
                            </a>
                        </p>

                        <p>This link expires in 15 minutes and can only be used once.</p>

                        <p>
                            If you did not request this reset, you can ignore
                            this email.
                        </p>

                        <hr style="border:0;border-top:1px solid #e5e7eb;">

                        <p style="font-size:12px;color:#64748b;">
                            PulsePath - Medical Appointment Management
                        </p>
                    </div>
                </body>
                </html>
                """.formatted(resetUrl);
    }
}
