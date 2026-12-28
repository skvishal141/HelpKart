package com.campuskart.campuskart_backend.controller;

import com.campuskart.campuskart_backend.entity.User;
import com.campuskart.campuskart_backend.repository.UserRepository;
import com.campuskart.campuskart_backend.service.JwtService;
import com.campuskart.campuskart_backend.service.OtpEmailService;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthOtpController {

    private final OtpEmailService otpEmailService;
    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    public record SendOtpRequest(@NotBlank @Email String email, String purpose) {}
    public record VerifyOtpRequest(@NotBlank @Email String email, @NotBlank String otp, String purpose) {}
    public record GoogleStartRequest(@NotBlank @Email String email, String name, String token) {}
    public record GoogleVerifyRequest(@NotBlank @Email String email, String name, @NotBlank String otp) {}
    public record ForgotPasswordRequest(@NotBlank @Email String email) {}
    public record ForgotPasswordVerifyRequest(@NotBlank @Email String email, @NotBlank String otp, String newPassword) {}

    @PostMapping("/send-otp")
    public ResponseEntity<?> sendOtp(@RequestBody SendOtpRequest req) {
        String email = req.email() == null ? "" : req.email().trim().toLowerCase();
        String purpose = req.purpose() == null ? "REGISTER" : req.purpose().trim().toUpperCase();

        if ("FORGOT_PASSWORD".equals(purpose)) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Use /api/auth/forgot-password/send-otp for password recovery."));
        }

        if ("REGISTER".equals(purpose) && userRepository.findByEmail(email).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "An account with this email already exists. Please log in."));
        }

        try {
            otpEmailService.sendOtp(email, purpose);
            return ResponseEntity.ok(Map.of("sent", true, "message", "OTP sent to " + email));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(Map.of("message", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(@RequestBody VerifyOtpRequest req) {
        String purpose = req.purpose() == null ? "REGISTER" : req.purpose().trim().toUpperCase();
        if ("FORGOT_PASSWORD".equals(purpose)) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Use /api/auth/forgot-password/verify-otp for password recovery."));
        }

        try {
            String token = otpEmailService.verifyOtp(req.email(), req.otp(), purpose);
            return ResponseEntity.ok(Map.of("verified", true, "verificationToken", token));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("verified", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/forgot-password/send-otp")
    public ResponseEntity<?> forgotPasswordSendOtp(@RequestBody ForgotPasswordRequest req) {
        String email = req.email() == null ? "" : req.email().trim().toLowerCase();
        if (email.isBlank() || !email.contains("@")) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Please enter a valid email address."));
        }

        if (userRepository.findByEmail(email).isPresent()) {
            try {
                otpEmailService.sendOtp(email, "FORGOT_PASSWORD");
            } catch (IllegalArgumentException e) {
                return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                        .body(Map.of("message", e.getMessage()));
            } catch (IllegalStateException e) {
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                        .body(Map.of("message", e.getMessage()));
            }
        }

        return ResponseEntity.ok(Map.of(
                "sent", true,
                "message", "If an account exists for " + email + ", a 6-digit OTP has been sent."
        ));
    }

    @PostMapping("/forgot-password/verify-otp")
    public ResponseEntity<?> forgotPasswordVerifyOtp(@RequestBody ForgotPasswordVerifyRequest req) {
        String email = req.email() == null ? "" : req.email().trim().toLowerCase();
        String otp = req.otp() == null ? "" : req.otp().trim();
        String newPassword = req.newPassword() == null ? "" : req.newPassword();

        if (email.isBlank() || otp.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Email and OTP are required."));
        }
        if (!newPassword.isBlank() && newPassword.length() < 6) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "New password must be at least 6 characters."));
        }

        try {
            String token = otpEmailService.verifyOtp(email, otp, "FORGOT_PASSWORD");
            otpEmailService.consumeVerificationToken(email, "FORGOT_PASSWORD", token);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }

        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid or expired OTP."));
        }

        if (!newPassword.isBlank()) {
            user.setPassword(passwordEncoder.encode(newPassword));
            userRepository.save(user);
        }

        String jwt = jwtService.generateToken(user);
        return ResponseEntity.ok(Map.of(
                "token", jwt,
                "email", user.getEmail(),
                "name", user.getName() == null ? "" : user.getName()
        ));
    }

    @PostMapping("/google/start")
    public ResponseEntity<?> googleStart(@RequestBody GoogleStartRequest req) {
        String email = req.email().trim().toLowerCase();
        otpEmailService.sendOtp(email, "GOOGLE");
        return ResponseEntity.ok(Map.of("sent", true, "message", "OTP sent to " + email));
    }

    @PostMapping("/google/verify-otp")
    public ResponseEntity<?> googleVerifyOtp(@RequestBody GoogleVerifyRequest req) {
        String email = req.email().trim().toLowerCase();
        try {
            otpEmailService.consumeVerificationToken(
                    email,
                    "GOOGLE",
                    otpEmailService.verifyOtp(email, req.otp(), "GOOGLE")
            );
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }

        User user = userRepository.findByEmail(email).orElseGet(() -> {
            String fallbackName = (req.name() == null || req.name().isBlank())
                    ? email.substring(0, email.indexOf('@'))
                    : req.name().trim();
            User created = User.builder()
                    .name(fallbackName)
                    .email(email)
                    .password(passwordEncoder.encode(UUID.randomUUID().toString()))
                    .build();
            return userRepository.save(created);
        });

        String jwt = jwtService.generateToken(user);
        return ResponseEntity.ok(Map.of(
                "token", jwt,
                "email", user.getEmail(),
                "name", user.getName() == null ? "" : user.getName()
        ));
    }
}
