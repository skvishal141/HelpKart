package com.campuskart.campuskart_backend.repository;

import com.campuskart.campuskart_backend.entity.Order;
import com.campuskart.campuskart_backend.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface OrderRepository extends JpaRepository<Order, UUID> {
    List<Order> findByStatus(OrderStatus status);
    List<Order> findByConsumerId(UUID consumerId);
    List<Order> findBySupplierId(UUID supplierId);
}