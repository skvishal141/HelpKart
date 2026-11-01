package com.campuskart.campuskart_backend.dto.response;

import com.campuskart.campuskart_backend.entity.OrderStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class OrderResponse {
    private UUID id;
    private String consumerName;
    private String supplierName;
    private String deliveryLocation;
    private OrderStatus status;
    private BigDecimal expectedTotalAmount;
    private BigDecimal escrowAmount;
    private BigDecimal appCommission;
    private BigDecimal supplierDeliveryFee;
    private String deliveryOtp; // Exposed so consumer knows their verification code
    private List<OrderItemResponse> items;
    private LocalDateTime createdAt;
}