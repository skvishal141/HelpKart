package com.campuskart.campuskart_backend.entity;

public enum OrderStatus {
    PENDING_ACCEPTANCE, // Consumer paid 50% escrow, waiting for a supplier
    ACCEPTED,           // Supplier claimed it and set their delivery fee
    PURCHASED,          // Supplier bought the items
    DELIVERED,          // OTP verified, funds released
    CANCELLED
}