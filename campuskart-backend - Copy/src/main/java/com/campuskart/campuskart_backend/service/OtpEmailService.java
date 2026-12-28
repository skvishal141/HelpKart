package com.campuskart.campuskart_backend.service;

import com.campuskart.campuskart_backend.entity.OtpVerification;
import com.campuskart.campuskart_backend.repository.OtpVerificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OtpEmailService {

    private static final SecureRandom RNG = new SecureRandom();
    private static final int MAX_ATTEMPTS = 5;
    private static final long RESEND_COOLDOWN_SECONDS = 60;

    private final OtpVerificationRepository otpRepo;
    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${app.mail.brevo-api-key:}")
    private String brevoApiKey;

    @Value("${app.mail.from:prajapatvishal013@gmail.com}")
    private String mailFrom;

    @Value("${app.mail.from-name:HelpKart}")
    private String mailFromName;

    @Transactional
    public void sendOtp(String rawEmail, String purpose) {
        String email = rawEmail.trim().toLowerCase();
        String normalizedPurpose = normalizePurpose(purpose);
        Instant now = Instant.now();

        otpRepo.findTopByEmailAndPurposeOrderByCreatedAtDesc(email, normalizedPurpose)
                .ifPresent(latest -> {
                    if (latest.getCreatedAt() != null
                            && latest.getCreatedAt().plusSeconds(RESEND_COOLDOWN_SECONDS).isAfter(now)) {
                        long wait = ChronoUnit.SECONDS.between(
                                now,
                                latest.getCreatedAt().plusSeconds(RESEND_COOLDOWN_SECONDS)
                        );
                        throw new IllegalArgumentException(
                                "Please wait " + Math.max(1, wait) + "s before requesting another OTP."
                        );
                    }
                });

        String otp = String.format("%06d", RNG.nextInt(1_000_000));

        OtpVerification record = OtpVerification.builder()
                .email(email)
                .purpose(normalizedPurpose)
                .otpHash(sha256(email + ":" + normalizedPurpose + ":" + otp))
                .expiresAt(now.plus(5, ChronoUnit.MINUTES))
                .attempts(0)
                .verified(false)
                .build();

        otpRepo.save(record);
        dispatchEmail(email, normalizedPurpose, otp);
    }

    @Transactional(noRollbackFor = IllegalArgumentException.class)
    public String verifyOtp(String rawEmail, String rawOtp, String purpose) {
        String email = rawEmail.trim().toLowerCase();
        String normalizedPurpose = normalizePurpose(purpose);
        String otp = rawOtp.trim();

        OtpVerification record = otpRepo
                .findTopByEmailAndPurposeOrderByCreatedAtDesc(email, normalizedPurpose)
                .orElseThrow(() -> new IllegalArgumentException("No OTP found. Please request a new OTP."));

        Instant now = Instant.now();
        if (record.isVerified()) {
            throw new IllegalArgumentException("OTP already used. Please request a new one.");
        }
        if (now.isAfter(record.getExpiresAt())) {
            throw new IllegalArgumentException("OTP has expired. Please request a new one.");
        }
        if (record.getAttempts() >= MAX_ATTEMPTS) {
            throw new IllegalArgumentException("Too many invalid attempts. Please request a new OTP.");
        }

        String expectedHash = sha256(email + ":" + normalizedPurpose + ":" + otp);
        if (!MessageDigest.isEqual(
                record.getOtpHash().getBytes(StandardCharsets.UTF_8),
                expectedHash.getBytes(StandardCharsets.UTF_8))) {
            record.setAttempts(record.getAttempts() + 1);
            otpRepo.save(record);
            throw new IllegalArgumentException("Invalid OTP.");
        }

        String token = UUID.randomUUID().toString();
        record.setVerified(true);
        record.setVerificationToken(token);
        record.setTokenExpiresAt(now.plus(15, ChronoUnit.MINUTES));
        otpRepo.save(record);
        return token;
    }

    @Transactional
    public void consumeVerificationToken(String rawEmail, String purpose, String verificationToken) {
        if (verificationToken == null || verificationToken.isBlank()) {
            throw new IllegalArgumentException("Email OTP verification is required.");
        }
        String email = rawEmail.trim().toLowerCase();
        String normalizedPurpose = normalizePurpose(purpose);

        OtpVerification record = otpRepo
                .findByEmailAndPurposeAndVerificationToken(email, normalizedPurpose, verificationToken.trim())
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired OTP verification token."));

        if (!record.isVerified()
                || record.getTokenExpiresAt() == null
                || Instant.now().isAfter(record.getTokenExpiresAt())) {
            throw new IllegalArgumentException("OTP verification expired. Please verify again.");
        }

        record.setVerificationToken(null);
        record.setTokenExpiresAt(null);
        otpRepo.save(record);
    }

    private void dispatchEmail(String toEmail, String purpose, String otp) {
        if (brevoApiKey == null || brevoApiKey.isBlank()) {
            throw new IllegalStateException("Email service is not configured (missing BREVO_API_KEY).");
        }

        String subject = switch (purpose) {
            case "GOOGLE" -> "Your HelpKart Google Sign-In OTP";
            case "FORGOT_PASSWORD" -> "Your HelpKart Account Recovery OTP";
            default -> "Your HelpKart Verification OTP";
        };

        String heading = "FORGOT_PASSWORD".equals(purpose)
                ? "HelpKart Account Recovery Code"
                : "HelpKart Verification Code";

        String html = "<div style='font-family:sans-serif;line-height:1.5'>"
                + "<h2>" + heading + "</h2>"
                + "<p>Your 6-digit OTP is: <strong style='font-size:22px;letter-spacing:4px'>" + otp + "</strong></p>"
                + "<p>This code expires in 5 minutes. If you did not request this, ignore this email.</p>"
                + "</div>";

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setAccept(List.of(MediaType.APPLICATION_JSON));
        headers.set("api-key", brevoApiKey.trim());

        Map<String, Object> body = Map.of(
                "sender", Map.of("name", mailFromName, "email", mailFrom),
                "to", List.of(Map.of("email", toEmail)),
                "subject", subject,
                "htmlContent", html
        );

        var entity = new HttpEntity<>(body, headers);
        ResponseEntity<String> resp = restTemplate.postForEntity(
                "https://api.brevo.com/v3/smtp/email",
                entity,
                String.class
        );

        if (!resp.getStatusCode().is2xxSuccessful()) {
            throw new IllegalStateException("Failed to deliver OTP email.");
        }
    }

    private String normalizePurpose(String purpose) {
        if ("GOOGLE".equalsIgnoreCase(purpose)) return "GOOGLE";
        if ("FORGOT_PASSWORD".equalsIgnoreCase(purpose)) return "FORGOT_PASSWORD";
        return "REGISTER";
    }

    private String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] bytes = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(bytes);
        } catch (Exception e) {
            throw new IllegalStateException("Could not hash OTP", e);
        }
    }
}
