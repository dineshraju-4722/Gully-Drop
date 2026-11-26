package com.gullydrop.service;

import com.gullydrop.entity.Order;
import com.gullydrop.entity.Product;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.repository.OrderRepository;
import com.gullydrop.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Component
public class OrderExpirationScheduler {

    private static final Logger log = LoggerFactory.getLogger(OrderExpirationScheduler.class);

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final EscrowService escrowService;
    private final int expirationHours;

    public OrderExpirationScheduler(OrderRepository orderRepository,
                                    ProductRepository productRepository,
                                    EscrowService escrowService,
                                    @Value("${gullydrop.orders.expiration-hours:24}") int expirationHours) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.escrowService = escrowService;
        this.expirationHours = expirationHours;
    }

    @Scheduled(fixedDelayString = "${gullydrop.orders.expiration-check-ms:300000}")
    @Transactional
    public int expireUnmatchedOrders() {
        Instant cutoff = Instant.now().minus(expirationHours, ChronoUnit.HOURS);
        List<Order> staleOrders = orderRepository.findByStatusAndCreatedAtBefore(OrderStatus.CREATED, cutoff);
        int expiredCount = 0;

        for (Order order : staleOrders) {
            try {
                escrowService.refundOrderPayment(order.getId());
                Product product = order.getProduct();
                if (product != null && product.getStockQuantity() != null) {
                    int qty = order.getQuantity() != null ? order.getQuantity() : 1;
                    product.setStockQuantity(product.getStockQuantity() + qty);
                    product.setIsAvailable(true);
                    productRepository.save(product);
                }
                order.setCancellationReason("Automatically expired after " + expirationHours + "h without commuter match");
                orderRepository.save(order);
                expiredCount++;
            } catch (Exception ex) {
                log.warn("Failed to expire stale order #{}: {}", order.getId(), ex.getMessage());
            }
        }

        if (expiredCount > 0) {
            log.info("OrderExpirationScheduler refunded {} stale CREATED orders", expiredCount);
        }
        return expiredCount;
    }
}
