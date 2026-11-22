package com.gullydrop.service;

import com.gullydrop.dto.wallet.WalletDto;
import com.gullydrop.entity.Order;
import com.gullydrop.entity.Product;
import com.gullydrop.entity.User;
import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.enums.Role;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.repository.OrderRepository;
import com.gullydrop.repository.ProductRepository;
import com.gullydrop.repository.UserRepository;
import com.gullydrop.spatial.GeometryUtils;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:postgresql://localhost:5433/gullydrop",
    "spring.datasource.username=gullydrop",
    "spring.datasource.password=gullydrop_secret",
    "spring.jpa.hibernate.ddl-auto=validate",
    "spring.flyway.enabled=false"
})
@Transactional
class EscrowServiceTest {

    @Autowired
    private EscrowService escrowService;

    @Autowired
    private WalletService walletService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    private User createTestUser(String email, Role role) {
        User user = User.builder()
                .fullName("User " + role)
                .email(email)
                .phone("+919111111111")
                .passwordHash("hashed")
                .kycStatus(KycStatus.VERIFIED)
                .build();
        user.setRoleSet(Set.of(role));
        return userRepository.save(user);
    }

    private Order createTestOrder(User buyer, User seller, User commuter, BigDecimal itemAmount, BigDecimal deliveryFee) {
        Product product = Product.builder()
                .seller(seller)
                .title("Handmade Pottery Vase")
                .price(itemAmount)
                .category("Crafts")
                .packageTier(PackageTier.BACKPACK)
                .pickupLocation(GeometryUtils.createPoint(77.60, 12.95))
                .pickupAddress("Jayanagar, Bengaluru")
                .isAvailable(true)
                .build();
        product = productRepository.save(product);

        Order order = Order.builder()
                .buyer(buyer)
                .seller(seller)
                .commuter(commuter)
                .product(product)
                .dropLocation(GeometryUtils.createPoint(77.63, 12.97))
                .dropAddress("Domlur, Bengaluru")
                .itemAmount(itemAmount)
                .deliveryFee(deliveryFee)
                .status(OrderStatus.CREATED)
                .build();
        return orderRepository.save(order);
    }

    @Test
    @DisplayName("Should lock order payment in escrow and settle payout upon delivery")
    void testLockAndSettlePayout() {
        User buyer = createTestUser("escrow.buyer1@test.com", Role.BUYER);
        User seller = createTestUser("escrow.seller1@test.com", Role.SELLER);
        User commuter = createTestUser("escrow.commuter1@test.com", Role.COMMUTER);

        BigDecimal itemAmount = new BigDecimal("450.00");
        BigDecimal deliveryFee = new BigDecimal("50.00");
        BigDecimal total = itemAmount.add(deliveryFee);

        Order order = createTestOrder(buyer, seller, commuter, itemAmount, deliveryFee);

        // 1. Lock payment
        escrowService.lockOrderPayment(order);

        WalletDto buyerWalletAfterLock = walletService.getWallet(buyer.getId());
        assertEquals(0, new BigDecimal("500.00").compareTo(buyerWalletAfterLock.getAvailableBalance()));
        assertEquals(0, total.compareTo(buyerWalletAfterLock.getLockedEscrowBalance()));

        // 2. Transition order to DELIVERED
        order.setStatus(OrderStatus.DELIVERED);
        orderRepository.save(order);

        // 3. Settle payout
        escrowService.settleOrderPayout(order.getId());

        // Check Buyer: escrow balance is 0
        WalletDto buyerWalletFinal = walletService.getWallet(buyer.getId());
        assertEquals(0, BigDecimal.ZERO.compareTo(buyerWalletFinal.getLockedEscrowBalance()));

        // Check Seller: received 450 (1000 + 450 = 1450)
        WalletDto sellerWallet = walletService.getWallet(seller.getId());
        assertEquals(0, new BigDecimal("1450.00").compareTo(sellerWallet.getAvailableBalance()));

        // Check Commuter: received 50 (1000 + 50 = 1050)
        WalletDto commuterWallet = walletService.getWallet(commuter.getId());
        assertEquals(0, new BigDecimal("1050.00").compareTo(commuterWallet.getAvailableBalance()));

        // Check Order status transitioned to COMPLETED
        Order completedOrder = orderRepository.findById(order.getId()).orElseThrow();
        assertEquals(OrderStatus.COMPLETED, completedOrder.getStatus());

        // 4. Idempotency test: settling an already completed order MUST throw BadRequestException
        assertThrows(BadRequestException.class, () -> escrowService.settleOrderPayout(order.getId()));
    }

    @Test
    @DisplayName("Should refund escrow payment back to buyer when order is cancelled")
    void testRefundPayment() {
        User buyer = createTestUser("escrow.buyer2@test.com", Role.BUYER);
        User seller = createTestUser("escrow.seller2@test.com", Role.SELLER);
        Order order = createTestOrder(buyer, seller, null, new BigDecimal("200.00"), new BigDecimal("40.00"));

        escrowService.lockOrderPayment(order);

        // Refund payment
        escrowService.refundOrderPayment(order.getId());

        WalletDto buyerWallet = walletService.getWallet(buyer.getId());
        assertEquals(0, new BigDecimal("1000.00").compareTo(buyerWallet.getAvailableBalance()));
        assertEquals(0, BigDecimal.ZERO.compareTo(buyerWallet.getLockedEscrowBalance()));

        Order cancelledOrder = orderRepository.findById(order.getId()).orElseThrow();
        assertEquals(OrderStatus.CANCELLED, cancelledOrder.getStatus());

        // Repeated refund must throw BadRequestException
        assertThrows(BadRequestException.class, () -> escrowService.refundOrderPayment(order.getId()));
    }
}
