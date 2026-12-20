package com.campuskart.campuskart_backend.repository;

import com.campuskart.campuskart_backend.entity.Order;
import com.campuskart.campuskart_backend.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import java.util.Optional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Repository
public interface OrderRepository extends JpaRepository<Order, UUID> {
    List<Order> findByStatus(OrderStatus status);
    List<Order> findByConsumerId(UUID consumerId);
    List<Order> findBySupplierId(UUID supplierId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Order o WHERE o.id = :id")
    Optional<Order> findByIdForUpdate(@Param("id") UUID id);
    // Total completed deliveries done by this user
    long countBySupplierIdAndStatus(UUID supplierId, OrderStatus status);

    // Total actual earnings from completed deliveries
    @Query("SELECT COALESCE(SUM(o.supplierDeliveryFee), 0) FROM Order o WHERE o.supplier.id = :supplierId AND o.status = :status")
    BigDecimal findTotalEarningsBySupplierId(@Param("supplierId") UUID supplierId, @Param("status") OrderStatus status);

    // Average rating given by consumers who received deliveries from this user
    @Query("SELECT COALESCE(AVG(o.rating), 0.0) FROM Order o WHERE o.supplier.id = :supplierId AND o.rating IS NOT NULL")
    Double findAverageRatingBySupplierId(@Param("supplierId") UUID supplierId);
}
