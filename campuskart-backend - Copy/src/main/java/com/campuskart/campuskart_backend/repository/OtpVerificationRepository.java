package com.campuskart.campuskart_backend.repository;

import com.campuskart.campuskart_backend.entity.OtpVerification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface OtpVerificationRepository extends JpaRepository<OtpVerification, UUID> {
    Optional<OtpVerification> findTopByEmailAndPurposeOrderByCreatedAtDesc(String email, String purpose);
    Optional<OtpVerification> findByEmailAndPurposeAndVerificationToken(
            String email, String purpose, String verificationToken
    );
}
