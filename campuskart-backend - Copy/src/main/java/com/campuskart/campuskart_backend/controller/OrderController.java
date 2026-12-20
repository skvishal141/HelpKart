package com.campuskart.campuskart_backend.controller;

import com.campuskart.campuskart_backend.dto.request.AcceptOrderRequest;
import com.campuskart.campuskart_backend.dto.request.CreateOrderRequest;
import com.campuskart.campuskart_backend.dto.request.VerifyOtpRequest;
import com.campuskart.campuskart_backend.dto.response.DashboardStatsResponse;
import com.campuskart.campuskart_backend.dto.response.OrderResponse;
import com.campuskart.campuskart_backend.service.OrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    public ResponseEntity<OrderResponse> createOrder(
            @RequestBody CreateOrderRequest request,
            Principal principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(orderService.createOrder(request, principal.getName()));
    }

    @GetMapping("/available")
    public ResponseEntity<List<OrderResponse>> getAvailableOrders() {
        return ResponseEntity.ok(orderService.getAvailableOrders());
    }

    @GetMapping("/my-requests")
    public ResponseEntity<List<OrderResponse>> getMyConsumerOrders(Principal principal) {
        return ResponseEntity.ok(orderService.getMyConsumerOrders(principal.getName()));
    }

    @GetMapping("/my-deliveries")
    public ResponseEntity<List<OrderResponse>> getMySupplierDeliveries(Principal principal) {
        return ResponseEntity.ok(orderService.getMySupplierDeliveries(principal.getName()));
    }

    @GetMapping("/dashboard/stats")
    public ResponseEntity<DashboardStatsResponse> getDashboardStats(Principal principal) {
        return ResponseEntity.ok(orderService.getDashboardStats(principal.getName()));
    }

    @PatchMapping("/{orderId}/accept")
    public ResponseEntity<OrderResponse> acceptOrder(
            @PathVariable UUID orderId,
            @RequestBody AcceptOrderRequest request,
            Principal principal
    ) {
        return ResponseEntity.ok(orderService.acceptOrder(orderId, request.getDeliveryFee(), principal.getName()));
    }

    @PatchMapping("/{orderId}/purchased")
    public ResponseEntity<OrderResponse> markAsPurchased(
            @PathVariable UUID orderId,
            Principal principal
    ) {
        return ResponseEntity.ok(orderService.markAsPurchased(orderId, principal.getName()));
    }

    @PostMapping("/{orderId}/complete")
    public ResponseEntity<OrderResponse> completeDelivery(
            @PathVariable UUID orderId,
            @RequestBody VerifyOtpRequest request,
            Principal principal
    ) {
        return ResponseEntity.ok(orderService.completeDelivery(orderId, request.getOtp(), principal.getName()));
    }

    @PatchMapping("/{orderId}/cancel")
    public ResponseEntity<String> cancelOrder(
            @PathVariable UUID orderId,
            @RequestBody Map<String, String> request,
            Principal principal
    ) {
        orderService.cancelOrder(orderId, request.get("reason"), principal.getName());
        return ResponseEntity.ok("Order cancelled successfully");
    }

    @PostMapping("/{orderId}/rate-supplier")
    public ResponseEntity<String> rateSupplier(
            @PathVariable UUID orderId,
            @RequestBody Map<String, Integer> request,
            Principal principal
    ) {
        orderService.rateSupplier(orderId, request.get("rating"), principal.getName());
        return ResponseEntity.ok("Rating submitted");
    }
}
