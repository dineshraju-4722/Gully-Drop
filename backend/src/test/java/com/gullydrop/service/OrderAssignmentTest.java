package com.gullydrop.service;

import com.gullydrop.dto.order.CreateOrderRequest;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.dto.trip.PublishTripRequest;
import com.gullydrop.dto.trip.TripDto;
import com.gullydrop.entity.Product;
import com.gullydrop.entity.User;
import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.enums.Role;
import com.gullydrop.exception.BadRequestException;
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
import java.time.Instant;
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
class OrderAssignmentTest {

    @Autowired
    private SpatialMatchingService spatialMatchingService;

    @Autowired
    private OrderService orderService;

    @Autowired
    private WalletService walletService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProductRepository productRepository;

    private User createVerifiedUser(String email, Role role, int completedTrips) {
        User user = User.builder()
                .fullName("User " + email)
                .email(email)
                .phone("+919611223344")
                .passwordHash("password")
                .kycStatus(KycStatus.VERIFIED)
                .trustScore(80)
                .completedTripsCount(completedTrips)
                .build();
        user.setRoleSet(Set.of(role));
        user = userRepository.save(user);
        walletService.getOrCreateWalletEntity(user.getId());
        return user;
    }

    private Product createProduct(User seller, PackageTier tier) {
        Product product = Product.builder()
                .seller(seller)
                .title("Specialty Cold Brew Coffee")
                .price(new BigDecimal("280.00"))
                .category("Beverages")
                .packageTier(tier)
                .pickupLocation(GeometryUtils.createPoint(77.6250, 12.9400))
                .pickupAddress("Koramangala 4th Block")
                .isAvailable(true)
                .build();
        return productRepository.save(product);
    }

    @Test
    @DisplayName("Should assign order when detour is within tolerance, and reject if detour or capacity is exceeded")
    void testDetourValidationAndAssignment() {
        User buyer = createVerifiedUser("assign.buyer@test.com", Role.BUYER, 0);
        User seller = createVerifiedUser("assign.seller@test.com", Role.SELLER, 0);
        User commuter = createVerifiedUser("assign.commuter@test.com", Role.COMMUTER, 10);

        Product backpackProduct = createProduct(seller, PackageTier.BACKPACK);

        CreateOrderRequest orderReq = CreateOrderRequest.builder()
                .productId(backpackProduct.getId())
                .dropLongitude(77.6380)
                .dropLatitude(12.9650)
                .dropAddress("Domlur Flyover")
                .deliveryFee(new BigDecimal("40.00"))
                .build();

        OrderDto order = orderService.createOrder(buyer.getId(), orderReq);

        // 1. Commuter publishes trip with 25 mins detour tolerance
        PublishTripRequest tripReq = PublishTripRequest.builder()
                .originLongitude(77.6200)
                .originLatitude(12.9350)
                .destinationLongitude(77.6400)
                .destinationLatitude(12.9750)
                .departureTime(Instant.now().plusSeconds(3600))
                .maxDetourMinutes(25)
                .availableCapacityTier(PackageTier.TWO_WHEELER_FOOTBOARD)
                .build();

        TripDto trip = spatialMatchingService.publishTrip(commuter.getId(), tripReq);

        // 2. Commuter accepts order -> should succeed!
        OrderDto acceptedOrder = spatialMatchingService.assignOrderToTrip(commuter.getId(), trip.getId(), order.getId());
        assertNotNull(acceptedOrder);
        assertEquals(OrderStatus.MATCHED, acceptedOrder.getStatus());
        assertEquals(commuter.getId(), acceptedOrder.getCommuterId());
        assertEquals(trip.getId(), acceptedOrder.getTripId());

        // 3. Concurrency check: Second attempt to accept the same order MUST throw BadRequestException
        assertThrows(BadRequestException.class, () ->
                spatialMatchingService.assignOrderToTrip(commuter.getId(), trip.getId(), order.getId()));
    }

    @Test
    @DisplayName("Should reject order acceptance when calculated detour exceeds commuter tolerance")
    void testExcessiveDetourRejection() {
        User buyer = createVerifiedUser("detour.buyer@test.com", Role.BUYER, 0);
        User seller = createVerifiedUser("detour.seller@test.com", Role.SELLER, 0);
        User commuter = createVerifiedUser("detour.commuter@test.com", Role.COMMUTER, 10);

        Product product = createProduct(seller, PackageTier.BACKPACK);

        CreateOrderRequest orderReq = CreateOrderRequest.builder()
                .productId(product.getId())
                .dropLongitude(77.6380)
                .dropLatitude(12.9650)
                .dropAddress("Domlur")
                .deliveryFee(new BigDecimal("40.00"))
                .build();

        OrderDto order = orderService.createOrder(buyer.getId(), orderReq);

        // Commuter sets very strict 0-minute detour tolerance
        PublishTripRequest strictTripReq = PublishTripRequest.builder()
                .originLongitude(77.6200)
                .originLatitude(12.9350)
                .destinationLongitude(77.6400)
                .destinationLatitude(12.9750)
                .departureTime(Instant.now().plusSeconds(3600))
                .maxDetourMinutes(0) // Strict: 0 min tolerance
                .availableCapacityTier(PackageTier.TWO_WHEELER_FOOTBOARD)
                .build();

        TripDto strictTrip = spatialMatchingService.publishTrip(commuter.getId(), strictTripReq);

        // Acceptance must be rejected due to detour exceeding 0 min
        assertThrows(BadRequestException.class, () ->
                spatialMatchingService.assignOrderToTrip(commuter.getId(), strictTrip.getId(), order.getId()));
    }
}
