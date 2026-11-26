package com.gullydrop.repository;

import com.gullydrop.entity.CommuterTrip;
import com.gullydrop.entity.Order;
import com.gullydrop.entity.User;
import com.gullydrop.enums.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    @EntityGraph(attributePaths = {"buyer", "seller", "commuter", "product", "trip"})
    List<Order> findByBuyerId(Long buyerId);

    @EntityGraph(attributePaths = {"buyer", "seller", "commuter", "product", "trip"})
    Page<Order> findByBuyerId(Long buyerId, Pageable pageable);

    @EntityGraph(attributePaths = {"buyer", "seller", "commuter", "product", "trip"})
    List<Order> findBySellerId(Long sellerId);

    @EntityGraph(attributePaths = {"buyer", "seller", "commuter", "product", "trip"})
    List<Order> findByCommuterId(Long commuterId);

    List<Order> findByStatus(OrderStatus status);
    List<Order> findByStatusAndCreatedAtBefore(OrderStatus status, Instant cutoff);
    boolean existsByProductId(Long productId);
    boolean existsByPickupPhotoUrlContainingOrDeliveryPhotoUrlContaining(String pickupPart, String deliveryPart);

    @Query(value = """
        SELECT DISTINCT o.* FROM orders o
        JOIN products p ON o.product_id = p.id
        WHERE o.status = 'CREATED'
        AND ST_DWithin(p.pickup_location::geography, ST_GeomFromText(:routeWkt, 4326)::geography, :corridorMeters)
        AND ST_DWithin(o.drop_location::geography, ST_GeomFromText(:routeWkt, 4326)::geography, :corridorMeters)
        """, nativeQuery = true)
    List<Order> findOrdersInCorridor(@Param("routeWkt") String routeWkt, @Param("corridorMeters") double corridorMeters);

    @Modifying(clearAutomatically = true)
    @Query("""
        UPDATE Order o 
        SET o.commuter = :commuter, 
            o.trip = :trip, 
            o.status = com.gullydrop.enums.OrderStatus.MATCHED, 
            o.updatedAt = CURRENT_TIMESTAMP 
        WHERE o.id = :orderId AND o.status = com.gullydrop.enums.OrderStatus.CREATED
        """)
    int atomicAcceptOrder(@Param("orderId") Long orderId, @Param("commuter") User commuter, @Param("trip") CommuterTrip trip);
}
