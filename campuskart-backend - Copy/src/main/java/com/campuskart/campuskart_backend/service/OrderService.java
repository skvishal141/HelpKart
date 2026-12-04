package com.campuskart.campuskart_backend.service;

import com.campuskart.campuskart_backend.dto.request.CreateOrderRequest;
import com.campuskart.campuskart_backend.dto.request.OrderItemRequest;
import com.campuskart.campuskart_backend.dto.response.OrderItemResponse;
import com.campuskart.campuskart_backend.dto.response.OrderResponse;
import com.campuskart.campuskart_backend.entity.Order;
import com.campuskart.campuskart_backend.entity.OrderItem;
import com.campuskart.campuskart_backend.entity.OrderStatus;
import com.campuskart.campuskart_backend.entity.User;
import com.campuskart.campuskart_backend.repository.OrderRepository;
import com.campuskart.campuskart_backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final WalletService walletService;

    private static final BigDecimal FEE_BOI = new BigDecimal("5.00");
    private static final BigDecimal FEE_SHREEJA = new BigDecimal("12.00");
    private static final BigDecimal FEE_DEFAULT = new BigDecimal("10.00");

    private BigDecimal calculateFixedDeliveryFee(String deliveryLocation) {
        if (deliveryLocation == null) {
            return FEE_DEFAULT;
        }
        String lower = deliveryLocation.toLowerCase();
        if (lower.contains("buy from: boi")) {
            return FEE_BOI;
        }
        if (lower.contains("shreeja home foods") || lower.contains("shreeja homes foods")) {
            return FEE_SHREEJA;
        }
        return FEE_DEFAULT;
    }

    @Transactional
    public OrderResponse createOrder(CreateOrderRequest request, String consumerEmail) {
        User consumer = userRepository.findByEmail(consumerEmail)
                .orElseThrow(() -> new RuntimeException("Consumer not found"));

        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new IllegalArgumentException("Order must contain at least one item");
        }

        BigDecimal totalExpected = BigDecimal.ZERO;

        List<OrderItem> orderItems = new ArrayList<>();
        for (OrderItemRequest itemReq : request.getItems()) {
            BigDecimal lineTotal = itemReq.getExpectedPrice()
                    .multiply(BigDecimal.valueOf(itemReq.getQuantity()));
            totalExpected = totalExpected.add(lineTotal);

            orderItems.add(OrderItem.builder()
                    .productName(itemReq.getProductName())
                    .quantity(itemReq.getQuantity())
                    .expectedPrice(itemReq.getExpectedPrice())
                    .build());
        }

        BigDecimal deliveryFee = calculateFixedDeliveryFee(request.getDeliveryLocation());
        String otp = String.format("%04d", new SecureRandom().nextInt(10000));

        Order order = Order.builder()
                .consumer(consumer)
                .deliveryLocation(request.getDeliveryLocation())
                .status(OrderStatus.PENDING_ACCEPTANCE)
                .expectedTotalAmount(totalExpected)
                .escrowAmount(BigDecimal.ZERO)
                .appCommission(BigDecimal.ZERO)
                .supplierDeliveryFee(deliveryFee)
                .deliveryOtp(otp)
                .build();

        for (OrderItem item : orderItems) {
            order.addItem(item);
        }

        Order savedOrder = orderRepository.save(order);
        return mapToResponse(savedOrder);
    }

    @Transactional
    public OrderResponse acceptOrder(UUID orderId, BigDecimal deliveryFee, String supplierEmail) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (order.getStatus() != OrderStatus.PENDING_ACCEPTANCE) {
            throw new IllegalStateException("Order is no longer available for acceptance");
        }

        User supplier = userRepository.findByEmail(supplierEmail)
                .orElseThrow(() -> new RuntimeException("Supplier not found"));

        if (order.getConsumer().getId().equals(supplier.getId())) {
            throw new IllegalArgumentException("You cannot accept your own order");
        }

        order.setSupplier(supplier);
        // Always enforce server-side fixed fee based on pickup location
        order.setSupplierDeliveryFee(calculateFixedDeliveryFee(order.getDeliveryLocation()));
        order.setStatus(OrderStatus.ACCEPTED);

        return mapToResponse(orderRepository.save(order));
    }

    @Transactional
    public OrderResponse markAsPurchased(UUID orderId, String supplierEmail) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (!order.getSupplier().getEmail().equals(supplierEmail)) {
            throw new SecurityException("Only the assigned supplier can update purchase status");
        }

        if (order.getStatus() != OrderStatus.ACCEPTED) {
            throw new IllegalStateException("Order must be ACCEPTED before marking as PURCHASED");
        }

        order.setStatus(OrderStatus.PURCHASED);
        return mapToResponse(orderRepository.save(order));
    }

    @Transactional
    public OrderResponse completeDelivery(UUID orderId, String otp, String supplierEmail) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (!order.getSupplier().getEmail().equals(supplierEmail)) {
            throw new SecurityException("Only the assigned supplier can complete the delivery");
        }

        if (order.getStatus() != OrderStatus.PURCHASED) {
            throw new IllegalStateException("Order items must be marked PURCHASED prior to handover");
        }

        if (!order.getDeliveryOtp().equals(otp)) {
            throw new IllegalArgumentException("Invalid OTP provided");
        }

        order.setStatus(OrderStatus.DELIVERED);
        order.setDeliveredAt(LocalDateTime.now());

        Order savedOrder = orderRepository.save(order);
        walletService.settleSuccessfulDelivery(savedOrder);

        return mapToResponse(savedOrder);
    }

    @Transactional
    public void cancelOrder(UUID orderId, String reason, String consumerEmail) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));
        User user = userRepository.findByEmail(consumerEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!order.getConsumer().getId().equals(user.getId())) {
            throw new SecurityException("Only the consumer can cancel this order");
        }

        order.setStatus(OrderStatus.CANCELLED);
        order.setCancellationReason(reason);

        if (reason == null || reason.trim().isEmpty() || reason.equalsIgnoreCase("Changed my mind")) {
            user.setConsumerRating(user.getConsumerRating() * 0.90);
            userRepository.save(user);
        }

        orderRepository.save(order);
    }

    @Transactional
    public void rateSupplier(UUID orderId, boolean badService, String consumerEmail) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (!order.getConsumer().getEmail().equals(consumerEmail)) {
            throw new SecurityException("Only the consumer can rate the delivery");
        }

        if (order.getStatus() != OrderStatus.DELIVERED) {
            throw new IllegalStateException("You can only rate a completed delivery");
        }

        if (badService && order.getSupplier() != null) {
            User supplier = order.getSupplier();
            supplier.setSupplierRating(supplier.getSupplierRating() * 0.90);
            userRepository.save(supplier);
        }
    }

    public List<OrderResponse> getAvailableOrders() {
        return orderRepository.findByStatus(OrderStatus.PENDING_ACCEPTANCE)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<OrderResponse> getMyConsumerOrders(String consumerEmail) {
        User consumer = userRepository.findByEmail(consumerEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return orderRepository.findByConsumerId(consumer.getId())
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<OrderResponse> getMySupplierDeliveries(String supplierEmail) {
        User supplier = userRepository.findByEmail(supplierEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return orderRepository.findBySupplierId(supplier.getId())
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private OrderResponse mapToResponse(Order order) {
        List<OrderItemResponse> itemResponses = order.getItems().stream()
                .map(item -> OrderItemResponse.builder()
                        .id(item.getId())
                        .productName(item.getProductName())
                        .quantity(item.getQuantity())
                        .expectedPrice(item.getExpectedPrice())
                        .build())
                .collect(Collectors.toList());

        return OrderResponse.builder()
                .id(order.getId())
                .consumerName(order.getConsumer().getName())
                .supplierName(order.getSupplier() != null ? order.getSupplier().getName() : null)
                .deliveryLocation(order.getDeliveryLocation())
                .status(order.getStatus())
                .expectedTotalAmount(order.getExpectedTotalAmount())
                .escrowAmount(order.getEscrowAmount())
                .appCommission(order.getAppCommission())
                .supplierDeliveryFee(order.getSupplierDeliveryFee())
                .deliveryOtp(order.getDeliveryOtp())
                .items(itemResponses)
                .createdAt(order.getCreatedAt())
                .build();
    }
}
