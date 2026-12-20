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

    @PostMapping("/send-otp")
    public ResponseEntity<?> sendOtp(@RequestBody SendOtpRequest req) {
        String email = req.email().trim().toLowerCase();
        String purpose = req.purpose() == null ? "REGISTER" : req.purpose().trim().toUpperCase();

        if ("REGISTER".equals(purpose) && userRepository.findByEmail(email).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "An account with this email already exists. Please log in."));
        }

        otpEmailService.sendOtp(email, purpose);
        return ResponseEntity.ok(Map.of("sent", true, "message", "OTP sent to " + email));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(@RequestBody VerifyOtpRequest req) {
        try {
            String token = otpEmailService.verifyOtp(req.email(), req.otp(), req.purpose());
            return ResponseEntity.ok(Map.of("verified", true, "verificationToken", token));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("verified", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/google/start")
    public ResponseEntity<?> googleStart(@RequestBody GoogleStartRequest req) {
        String email = req.email().trim().toLowerCase();
        // TODO: In production, verify req.token() with Google's tokeninfo / ID token verifier before trusting email.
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

        String jwt = jwtService.generateToken(user); // Adjust if your JwtService takes UserDetails
        return ResponseEntity.ok(Map.of(
                "token", jwt,
                "email", user.getEmail(),
                "name", user.getName()
        ));
    }
}
