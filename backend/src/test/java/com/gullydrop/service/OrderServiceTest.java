package com.gullydrop.service;

import com.gullydrop.dto.order.CreateOrderRequest;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.dto.wallet.WalletDto;
import com.gullydrop.entity.Product;
import com.gullydrop.entity.User;
import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.enums.Role;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.exception.UnauthorizedException;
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
class OrderServiceTest {

    @Autowired
    private OrderService orderService;

    @Autowired
    private WalletService walletService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProductRepository productRepository;

    private User createTestUser(String email, Role role, KycStatus kycStatus, int trips) {
        User user = User.builder()
                .fullName("User " + email)
                .email(email)
                .phone("+919876543999")
                .passwordHash("password")
                .kycStatus(kycStatus)
                .completedTripsCount(trips)
                .build();
        user.setRoleSet(Set.of(role));
        user = userRepository.save(user);

        // Auto-provision wallet
        walletService.getOrCreateWalletEntity(user.getId());
        return user;
    }

    private Product createProduct(User seller) {
        Product product = Product.builder()
                .seller(seller)
                .title("Artisan Bakery Sourdough Bread")
                .price(new BigDecimal("220.00"))
                .category("Bakery")
                .packageTier(PackageTier.BACKPACK)
                .pickupLocation(GeometryUtils.createPoint(77.61, 12.93))
                .pickupAddress("BTM Layout, Bengaluru")
                .isAvailable(true)
                .build();
        return productRepository.save(product);
    }

    @Test
    @DisplayName("Should create order, lock escrow funds, and transition through legal state machine lifecycle")
    void testOrderLifecycleTransitions() {
        User buyer = createTestUser("buyer.order@test.com", Role.BUYER, KycStatus.VERIFIED, 0);
        User seller = createTestUser("seller.order@test.com", Role.SELLER, KycStatus.VERIFIED, 0);
        User commuter = createTestUser("commuter.order@test.com", Role.COMMUTER, KycStatus.VERIFIED, 8);
        Product product = createProduct(seller);

        // 1. Create order
        CreateOrderRequest request = CreateOrderRequest.builder()
                .productId(product.getId())
                .dropLatitude(12.97)
                .dropLongitude(77.64)
                .dropAddress("Indiranagar, Bengaluru")
                .deliveryFee(new BigDecimal("40.00"))
                .build();

        OrderDto created = orderService.createOrder(buyer.getId(), request);
        assertNotNull(created.getId());
        assertEquals(OrderStatus.CREATED, created.getStatus());

        // Check Buyer Wallet: 1000 - 260 = 740 available, 260 locked
        WalletDto buyerWallet = walletService.getWallet(buyer.getId());
        assertEquals(0, new BigDecimal("740.00").compareTo(buyerWallet.getAvailableBalance()));
        assertEquals(0, new BigDecimal("260.00").compareTo(buyerWallet.getLockedEscrowBalance()));

        // 2. Match order to Commuter
        OrderDto matched = orderService.matchOrder(commuter.getId(), null, created.getId());
        assertEquals(OrderStatus.MATCHED, matched.getStatus());
        assertEquals(commuter.getId(), matched.getCommuterId());

        // 3. Legal transitions: MATCHED -> PICKED_UP -> IN_TRANSIT -> DELIVERED
        OrderDto pickedUp = orderService.transitionState(commuter.getId(), created.getId(), OrderStatus.PICKED_UP);
        assertEquals(OrderStatus.PICKED_UP, pickedUp.getStatus());

        OrderDto inTransit = orderService.transitionState(commuter.getId(), created.getId(), OrderStatus.IN_TRANSIT);
        assertEquals(OrderStatus.IN_TRANSIT, inTransit.getStatus());

        OrderDto delivered = orderService.transitionState(commuter.getId(), created.getId(), OrderStatus.DELIVERED);
        assertEquals(OrderStatus.DELIVERED, delivered.getStatus());

        // 4. Illegal transition: Cannot jump directly from DELIVERED to CREATED
        assertThrows(BadRequestException.class, () ->
                orderService.transitionState(commuter.getId(), created.getId(), OrderStatus.CREATED));
    }

    @Test
    @DisplayName("Should cancel order before pickup and restore buyer escrow funds")
    void testCancelOrderAndRefund() {
        User buyer = createTestUser("buyer.cancel@test.com", Role.BUYER, KycStatus.VERIFIED, 0);
        User seller = createTestUser("seller.cancel@test.com", Role.SELLER, KycStatus.VERIFIED, 0);
        Product product = createProduct(seller);

        CreateOrderRequest request = CreateOrderRequest.builder()
                .productId(product.getId())
                .dropLatitude(12.95)
                .dropLongitude(77.62)
                .dropAddress("HSR Layout, Bengaluru")
                .deliveryFee(new BigDecimal("50.00"))
                .build();

        OrderDto created = orderService.createOrder(buyer.getId(), request);

        // Cancel order
        OrderDto cancelled = orderService.cancelOrder(buyer.getId(), created.getId());
        assertEquals(OrderStatus.CANCELLED, cancelled.getStatus());

        // Verify full refund to buyer
        WalletDto buyerWallet = walletService.getWallet(buyer.getId());
        assertEquals(0, new BigDecimal("1000.00").compareTo(buyerWallet.getAvailableBalance()));
        assertEquals(0, BigDecimal.ZERO.compareTo(buyerWallet.getLockedEscrowBalance()));
    }

    @Test
    @DisplayName("Should reject unauthorized user trying to view or modify someone else's order")
    void testUnauthorizedParticipantAccess() {
        User buyer = createTestUser("buyer.auth@test.com", Role.BUYER, KycStatus.VERIFIED, 0);
        User seller = createTestUser("seller.auth@test.com", Role.SELLER, KycStatus.VERIFIED, 0);
        User stranger = createTestUser("stranger@test.com", Role.BUYER, KycStatus.VERIFIED, 0);
        Product product = createProduct(seller);

        CreateOrderRequest request = CreateOrderRequest.builder()
                .productId(product.getId())
                .dropLatitude(12.95)
                .dropLongitude(77.62)
                .dropAddress("HSR Layout")
                .deliveryFee(new BigDecimal("30.00"))
                .build();

        OrderDto created = orderService.createOrder(buyer.getId(), request);

        // Stranger attempting to view order must throw UnauthorizedException
        assertThrows(UnauthorizedException.class, () ->
                orderService.getOrderById(stranger.getId(), created.getId()));
    }
}
