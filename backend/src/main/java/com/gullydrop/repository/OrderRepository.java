package com.gullydrop.repository;

import com.gullydrop.entity.Order;
import com.gullydrop.enums.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByBuyerId(Long buyerId);
    List<Order> findBySellerId(Long sellerId);
    List<Order> findByCommuterId(Long commuterId);
    List<Order> findByStatus(OrderStatus status);
}
