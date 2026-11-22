package com.gullydrop.service;

import com.gullydrop.dto.matching.MatchedOrderDto;
import com.gullydrop.dto.order.CreateOrderRequest;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.dto.trip.PublishTripRequest;
import com.gullydrop.dto.trip.TripDto;
import com.gullydrop.entity.Product;
import com.gullydrop.entity.User;
import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.enums.Role;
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
import java.util.List;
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
class SpatialCorridorMatchingTest {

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

    private User createVerifiedUser(String email, Role role) {
        User user = User.builder()
                .fullName("User " + email)
                .email(email)
                .phone("+919600000001")
                .passwordHash("hashed")
                .kycStatus(KycStatus.VERIFIED)
                .trustScore(80)
                .completedTripsCount(10)
                .build();
        user.setRoleSet(Set.of(role));
        user = userRepository.save(user);
        walletService.getOrCreateWalletEntity(user.getId());
        return user;
    }

    private Product createProduct(User seller, String title, double lon, double lat, PackageTier tier) {
        Product product = Product.builder()
                .seller(seller)
                .title(title)
                .price(new BigDecimal("250.00"))
                .category("Specialty")
                .packageTier(tier)
                .pickupLocation(GeometryUtils.createPoint(lon, lat))
                .pickupAddress("Pickup Point, Bengaluru")
                .isAvailable(true)
                .build();
        return productRepository.save(product);
    }

    @Test
    @DisplayName("Should match orders within 3,000m corridor and reject out-of-corridor or incompatible capacity orders")
    void testCorridorMatchingAndFiltering() {
        User buyer = createVerifiedUser("corridor.buyer@test.com", Role.BUYER);
        User seller = createVerifiedUser("corridor.seller@test.com", Role.SELLER);
        User commuter = createVerifiedUser("corridor.commuter@test.com", Role.COMMUTER);

        // Commuter Trip: Koramangala (77.6200, 12.9352) to Indiranagar (77.6400, 12.9780)
        // Commuter capacity: TWO_WHEELER_FOOTBOARD
        PublishTripRequest tripReq = PublishTripRequest.builder()
                .originLongitude(77.6200)
                .originLatitude(12.9352)
                .destinationLongitude(77.6400)
                .destinationLatitude(12.9780)
                .departureTime(Instant.now().plusSeconds(7200))
                .maxDetourMinutes(25)
                .availableCapacityTier(PackageTier.TWO_WHEELER_FOOTBOARD)
                .build();

        TripDto trip = spatialMatchingService.publishTrip(commuter.getId(), tripReq);
        assertNotNull(trip.getId());

        // 1. Order A: Within Corridor (~800m off route path) & Fits Capacity (BACKPACK)
        Product productInside = createProduct(seller, "Organic Honey", 77.6300, 12.9500, PackageTier.BACKPACK);
        CreateOrderRequest orderReqA = CreateOrderRequest.builder()
                .productId(productInside.getId())
                .dropLongitude(77.6380)
                .dropLatitude(12.9700)
                .dropAddress("Domlur, Bengaluru")
                .deliveryFee(new BigDecimal("45.00"))
                .build();
        OrderDto orderA = orderService.createOrder(buyer.getId(), orderReqA);

        // 2. Order B: Far Outside Corridor (>15km away in Electronic City)
        Product productFar = createProduct(seller, "Garden Tools", 77.6800, 12.8400, PackageTier.BACKPACK);
        CreateOrderRequest orderReqB = CreateOrderRequest.builder()
                .productId(productFar.getId())
                .dropLongitude(77.6900)
                .dropLatitude(12.8500)
                .dropAddress("Electronic City Phase 1")
                .deliveryFee(new BigDecimal("60.00"))
                .build();
        OrderDto orderB = orderService.createOrder(buyer.getId(), orderReqB);

        // 3. Order C: Inside corridor, BUT requires CAR_TRUNK (Commuter only has TWO_WHEELER_FOOTBOARD)
        Product productOversized = createProduct(seller, "Heavy Furniture Box", 77.6250, 12.9450, PackageTier.CAR_TRUNK);
        CreateOrderRequest orderReqC = CreateOrderRequest.builder()
                .productId(productOversized.getId())
                .dropLongitude(77.6390)
                .dropLatitude(12.9720)
                .dropAddress("Indiranagar 100ft")
                .deliveryFee(new BigDecimal("120.00"))
                .build();
        OrderDto orderC = orderService.createOrder(buyer.getId(), orderReqC);

        // Execute PostGIS spatial corridor matching
        List<MatchedOrderDto> matchedOrders = spatialMatchingService.findMatchedOrdersForTrip(commuter.getId(), trip.getId());

        assertNotNull(matchedOrders);
        // Only Order A should match!
        assertTrue(matchedOrders.stream().anyMatch(m -> m.getOrder().getId().equals(orderA.getId())),
                "Order A within corridor should be matched");
        assertFalse(matchedOrders.stream().anyMatch(m -> m.getOrder().getId().equals(orderB.getId())),
                "Order B far outside corridor should NOT be matched");
        assertFalse(matchedOrders.stream().anyMatch(m -> m.getOrder().getId().equals(orderC.getId())),
                "Order C with CAR_TRUNK tier should NOT match two-wheeler commuter");

        // Verify estimated detour is calculated
        MatchedOrderDto matchA = matchedOrders.stream()
                .filter(m -> m.getOrder().getId().equals(orderA.getId()))
                .findFirst()
                .orElseThrow();
        assertTrue(matchA.getEstimatedDetourMinutes() >= 0.0);
        assertTrue(matchA.isDetourAcceptable());
    }
}
