package com.gullydrop.service;

import com.gullydrop.entity.Order;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.repository.OrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
public class EscrowService {

    private final WalletService walletService;
    private final OrderRepository orderRepository;

    public EscrowService(WalletService walletService, OrderRepository orderRepository) {
        this.walletService = walletService;
        this.orderRepository = orderRepository;
    }

    @Transactional(isolation = Isolation.REPEATABLE_READ)
    public void lockOrderPayment(Order order) {
        if (order == null || order.getBuyer() == null) {
            throw new BadRequestException("Order and buyer must not be null");
        }

        BigDecimal total = order.getItemAmount().add(order.getDeliveryFee());
        walletService.lockEscrow(order.getBuyer().getId(), order, total);
    }

    @Transactional(isolation = Isolation.REPEATABLE_READ)
    public void settleOrderPayout(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new BadRequestException("Order not found with id: " + orderId));

        // Idempotency check: Cannot settle order that is already settled or completed or cancelled
        if (order.getStatus() == OrderStatus.COMPLETED) {
            throw new BadRequestException("Order #" + orderId + " has already been settled and completed");
        }
        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new BadRequestException("Cannot settle payout for cancelled order #" + orderId);
        }
        if (order.getStatus() != OrderStatus.DELIVERED) {
            throw new BadRequestException("Order #" + orderId + " must be in DELIVERED status to settle payout. Current status: " + order.getStatus());
        }

        Long commuterId = order.getCommuter() != null ? order.getCommuter().getId() : null;
        walletService.releaseEscrow(
                order.getBuyer().getId(),
                order.getSeller().getId(),
                commuterId,
                order,
                order.getItemAmount(),
                order.getDeliveryFee()
        );

        order.setStatus(OrderStatus.COMPLETED);
        orderRepository.save(order);
    }

    @Transactional(isolation = Isolation.REPEATABLE_READ)
    public void refundOrderPayment(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new BadRequestException("Order not found with id: " + orderId));

        if (order.getStatus() == OrderStatus.COMPLETED) {
            throw new BadRequestException("Cannot refund completed order #" + orderId);
        }
        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new BadRequestException("Order #" + orderId + " is already cancelled and refunded");
        }

        BigDecimal total = order.getItemAmount().add(order.getDeliveryFee());
        walletService.refundEscrow(order.getBuyer().getId(), order, total);

        order.setStatus(OrderStatus.CANCELLED);
        orderRepository.save(order);
    }
}
