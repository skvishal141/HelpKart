package com.campuskart.campuskart_backend.dto.response;

import java.math.BigDecimal;

public record DashboardStatsResponse(
    BigDecimal totalEarnings,
    long completedDeliveries,
    double averageRating
) {}
