package com.gullydrop.service;

import com.gullydrop.dto.delivery.OtpDisplayResponse;
import com.gullydrop.dto.delivery.VerifyOtpRequest;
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
class DeliveryHandoffTest {

    @Autowired
    private OrderService orderService;

    @Autowired
    private DeliveryService deliveryService;

    @Autowired
    private WalletService walletService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProductRepository productRepository;

    private User createTestUser(String email, Role role, KycStatus kycStatus) {
        User user = User.builder()
                .fullName("User " + email)
                .email(email)
                .phone("+919876543000")
                .passwordHash("hashed")
                .kycStatus(kycStatus)
                .trustScore(50)
                .completedTripsCount(0)
                .build();
        user.setRoleSet(Set.of(role));
        user = userRepository.save(user);
        walletService.getOrCreateWalletEntity(user.getId());
        return user;
    }

    private Product createProduct(User seller) {
        Product product = Product.builder()
                .seller(seller)
                .title("Handmade Scented Candle")
                .price(new BigDecimal("300.00"))
                .category("Home")
                .packageTier(PackageTier.BACKPACK)
                .pickupLocation(GeometryUtils.createPoint(77.60, 12.92))
                .pickupAddress("JP Nagar, Bengaluru")
                .isAvailable(true)
                .build();
        return productRepository.save(product);
    }

    @Test
    @DisplayName("Should successfully execute dual OTP handoffs (pickup & delivery) with evidence photos and escrow payout")
    void testDualOtpHandoffFlow() {
        User buyer = createTestUser("buyer.otp@test.com", Role.BUYER, KycStatus.VERIFIED);
        User seller = createTestUser("seller.otp@test.com", Role.SELLER, KycStatus.VERIFIED);
        User commuter = createTestUser("commuter.otp@test.com", Role.COMMUTER, KycStatus.VERIFIED);
        Product product = createProduct(seller);

        // 1. Create order
        CreateOrderRequest orderReq = CreateOrderRequest.builder()
                .productId(product.getId())
                .dropLatitude(12.98)
                .dropLongitude(77.65)
                .dropAddress("Kalyan Nagar, Bengaluru")
                .deliveryFee(new BigDecimal("50.00"))
                .build();

        OrderDto order = orderService.createOrder(buyer.getId(), orderReq);
        Long orderId = order.getId();

        // 2. Commuter matches order
        orderService.matchOrder(commuter.getId(), null, orderId);

        // 3. Security check: Commuter cannot see pickup OTP directly
        assertThrows(UnauthorizedException.class, () -> deliveryService.getPickupOtp(commuter.getId(), orderId));

        // 4. Seller retrieves pickup OTP
        OtpDisplayResponse pickupOtpResponse = deliveryService.getPickupOtp(seller.getId(), orderId);
        assertNotNull(pickupOtpResponse);
        assertNotNull(pickupOtpResponse.getOtp());
        assertEquals(6, pickupOtpResponse.getOtp().length());

        // 5. Commuter attempts pickup with WRONG OTP -> fails
        VerifyOtpRequest wrongPickupReq = VerifyOtpRequest.builder()
                .otp("000000")
                .photoUrl("https://storage.gullydrop.local/pickup.jpg")
                .build();
        assertThrows(BadRequestException.class, () ->
                deliveryService.verifyPickup(commuter.getId(), orderId, wrongPickupReq));

        // 6. Commuter verifies pickup with CORRECT OTP and photo evidence
        VerifyOtpRequest correctPickupReq = VerifyOtpRequest.builder()
                .otp(pickupOtpResponse.getOtp())
                .photoUrl("https://storage.gullydrop.local/pickup_evidence.jpg")
                .build();
        OrderDto pickedUpOrder = deliveryService.verifyPickup(commuter.getId(), orderId, correctPickupReq);
        assertEquals(OrderStatus.IN_TRANSIT, pickedUpOrder.getStatus());
        assertEquals("https://storage.gullydrop.local/pickup_evidence.jpg", pickedUpOrder.getPickupPhotoUrl());

        // 7. Buyer retrieves delivery OTP
        OtpDisplayResponse deliveryOtpResponse = deliveryService.getDeliveryOtp(buyer.getId(), orderId);
        assertNotNull(deliveryOtpResponse);
        assertNotNull(deliveryOtpResponse.getOtp());
        assertEquals(6, deliveryOtpResponse.getOtp().length());

        // 8. Commuter attempts delivery with WRONG OTP -> fails
        VerifyOtpRequest wrongDeliveryReq = VerifyOtpRequest.builder()
                .otp("999999")
                .photoUrl("https://storage.gullydrop.local/delivery.jpg")
                .build();
        assertThrows(BadRequestException.class, () ->
                deliveryService.verifyDelivery(commuter.getId(), orderId, wrongDeliveryReq));

        // 9. Commuter verifies delivery with CORRECT OTP and photo evidence
        VerifyOtpRequest correctDeliveryReq = VerifyOtpRequest.builder()
                .otp(deliveryOtpResponse.getOtp())
                .photoUrl("https://storage.gullydrop.local/delivery_evidence.jpg")
                .build();
        OrderDto completedOrder = deliveryService.verifyDelivery(commuter.getId(), orderId, correctDeliveryReq);

        // Verification: order transitioned to COMPLETED
        assertEquals(OrderStatus.COMPLETED, completedOrder.getStatus());
        assertEquals("https://storage.gullydrop.local/delivery_evidence.jpg", completedOrder.getDeliveryPhotoUrl());

        // Verification: Buyer escrow balance is 0
        WalletDto buyerWallet = walletService.getWallet(buyer.getId());
        assertEquals(0, BigDecimal.ZERO.compareTo(buyerWallet.getLockedEscrowBalance()));

        // Verification: Seller received item amount (1000 + 300 = 1300)
        WalletDto sellerWallet = walletService.getWallet(seller.getId());
        assertEquals(0, new BigDecimal("1300.00").compareTo(sellerWallet.getAvailableBalance()));

        // Verification: Commuter received delivery fee (1000 + 50 = 1050)
        WalletDto commuterWallet = walletService.getWallet(commuter.getId());
        assertEquals(0, new BigDecimal("1050.00").compareTo(commuterWallet.getAvailableBalance()));

        // Verification: Commuter completed trips count incremented and trust score increased
        User updatedCommuter = userRepository.findById(commuter.getId()).orElseThrow();
        assertEquals(1, updatedCommuter.getCompletedTripsCount());
        assertEquals(55, updatedCommuter.getTrustScore());
    }
}
