package com.gullydrop.repository;

import com.gullydrop.entity.Order;
import com.gullydrop.enums.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByBuyerId(Long buyerId);
    List<Order> findBySellerId(Long sellerId);
    List<Order> findByCommuterId(Long commuterId);
    List<Order> findByStatus(OrderStatus status);

    @Query(value = """
        SELECT DISTINCT o.* FROM orders o
        JOIN products p ON o.product_id = p.id
        WHERE o.status = 'CREATED'
        AND ST_DWithin(p.pickup_location::geography, ST_GeomFromText(:routeWkt, 4326)::geography, :corridorMeters)
        AND ST_DWithin(o.drop_location::geography, ST_GeomFromText(:routeWkt, 4326)::geography, :corridorMeters)
        """, nativeQuery = true)
    List<Order> findOrdersInCorridor(@Param("routeWkt") String routeWkt, @Param("corridorMeters") double corridorMeters);
}
