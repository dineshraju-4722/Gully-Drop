package com.gullydrop.integration;

import com.gullydrop.dto.cart.CartItemRequest;
import com.gullydrop.dto.cart.CheckoutRequest;
import com.gullydrop.dto.cart.CheckoutResultDto;
import com.gullydrop.dto.delivery.OtpDisplayResponse;
import com.gullydrop.dto.delivery.VerifyOtpRequest;
import com.gullydrop.dto.matching.MatchedOrderDto;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.dto.routing.RouteResponse;
import com.gullydrop.dto.trip.PublishTripRequest;
import com.gullydrop.dto.trip.TripDto;
import com.gullydrop.dto.wallet.WalletDto;
import com.gullydrop.entity.Product;
import com.gullydrop.entity.User;
import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.enums.Role;
import com.gullydrop.repository.ProductRepository;
import com.gullydrop.repository.UserRepository;
import com.gullydrop.service.*;
import com.gullydrop.spatial.GeometryUtils;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.locationtech.jts.geom.Coordinate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

/**
 * End-to-end PostgreSQL + PostGIS + Flyway V1-V8 integration test using Testcontainers.
 * Runs full Flyway migrations and tests multi-seller cart escrow locking, PostGIS ST_DWithin
 * corridor matching, dual-OTP handoffs, and wallet payout settlement.
 * Annotated with disabledWithoutDocker = true so non-Docker unit suites remain runnable locally.
 */
@SpringBootTest
@Testcontainers(disabledWithoutDocker = true)
class PostgisEscrowIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgis = new PostgreSQLContainer<>(
            DockerImageName.parse("postgis/postgis:16-3.4-alpine").asCompatibleSubstituteFor("postgres"))
            .withDatabaseName("gullydrop")
            .withUsername("gullydrop")
            .withPassword("gullydrop_secret");

    @Autowired private UserRepository userRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private WalletService walletService;
    @Autowired private CartService cartService;
    @Autowired private SpatialMatchingService spatialMatchingService;
    @Autowired private DeliveryService deliveryService;

    @MockitoBean
    private OsrmRoutingService osrmRoutingService;

    @Test
    @DisplayName("Flyway V1-V8 + Multi-seller Cart Checkout + PostGIS ST_DWithin Match + Dual OTP Payout")
    void fullMultiSellerCorridorEscrowLifecycle() {
        List<Coordinate> corridor = List.of(
                new Coordinate(77.6412, 12.9719), // Indiranagar
                new Coordinate(77.6245, 12.9352)  // Koramangala
        );
        when(osrmRoutingService.calculateRoute(any(), any())).thenReturn(RouteResponse.builder()
                .distanceMeters(5400.0)
                .durationSeconds(900.0)
                .durationMinutes(15.0)
                .coordinates(corridor)
                .routeLineString(GeometryUtils.createLineString(corridor))
                .routingSource("OSRM_LIVE")
                .build());
        when(osrmRoutingService.calculateDetourMinutes(any(), any(), any(), any())).thenReturn(4.5);

        User buyer = saveUser("tc-buyer@gullydrop.com", Role.BUYER);
        User seller1 = saveUser("tc-seller1@gullydrop.com", Role.SELLER);
        User seller2 = saveUser("tc-seller2@gullydrop.com", Role.SELLER);
        User commuter = saveUser("tc-commuter@gullydrop.com", Role.COMMUTER);

        // Ensure buyer has plenty of funds in real Postgres ledger
        walletService.topUp(buyer.getId(), new BigDecimal("1000.00"));

        Product p1 = productRepository.save(Product.builder()
                .seller(seller1)
                .title("Filter Coffee tin")
                .price(new BigDecimal("250.00"))
                .category("Coffee")
                .packageTier(PackageTier.BACKPACK)
                .pickupLocation(GeometryUtils.createPoint(77.6380, 12.9680))
                .pickupAddress("Indiranagar 100ft Rd")
                .stockQuantity(10)
                .isAvailable(true)
                .moderationStatus("APPROVED")
                .build());

        Product p2 = productRepository.save(Product.builder()
                .seller(seller2)
                .title("Sourdough Country Loaf")
                .price(new BigDecimal("180.00"))
                .category("Bakery")
                .packageTier(PackageTier.BACKPACK)
                .pickupLocation(GeometryUtils.createPoint(77.6300, 12.9500))
                .pickupAddress("Domlur Inner Ring")
                .stockQuantity(10)
                .isAvailable(true)
                .moderationStatus("APPROVED")
                .build());

        cartService.addItem(buyer.getId(), CartItemRequest.builder().productId(p1.getId()).quantity(1).build());
        cartService.addItem(buyer.getId(), CartItemRequest.builder().productId(p2.getId()).quantity(1).build());

        CheckoutResultDto checkout = cartService.checkout(buyer.getId(), CheckoutRequest.builder()
                .dropLatitude(12.9352)
                .dropLongitude(77.6245)
                .dropAddress("Koramangala 4th Block")
                .build());

        assertNotNull(checkout.getOrderGroupId());
        assertEquals(2, checkout.getOrders().size());
        Long primaryOrderId = checkout.getOrders().get(0).getId();

        // Inventory atomically reserved
        assertEquals(9, productRepository.findById(p1.getId()).orElseThrow().getStockQuantity());

        // Commuter publishes trip along Indiranagar -> Koramangala
        TripDto trip = spatialMatchingService.publishTrip(commuter.getId(), PublishTripRequest.builder()
                .originLatitude(12.9719)
                .originLongitude(77.6412)
                .destinationLatitude(12.9352)
                .destinationLongitude(77.6245)
                .departureTime(Instant.now().plus(15, ChronoUnit.MINUTES))
                .maxDetourMinutes(15)
                .availableCapacityTier(PackageTier.TWO_WHEELER_FOOTBOARD)
                .build());

        // Real PostGIS ST_DWithin query returns orders along route corridor
        List<MatchedOrderDto> matches = spatialMatchingService.findMatchedOrdersForTrip(commuter.getId(), trip.getId());
        assertTrue(matches.stream().anyMatch(m -> m.getOrder().getId().equals(primaryOrderId)));

        // Assign, verify pickup OTP, verify delivery OTP -> escrow release
        OrderDto assigned = spatialMatchingService.assignOrderToTrip(commuter.getId(), trip.getId(), primaryOrderId);
        assertEquals(OrderStatus.MATCHED, assigned.getStatus());

        OtpDisplayResponse pickupOtp = deliveryService.getPickupOtp(seller1.getId(), primaryOrderId);
        OrderDto inTransit = deliveryService.verifyPickup(commuter.getId(), primaryOrderId,
                VerifyOtpRequest.builder().otp(pickupOtp.getOtp()).photoUrl("/api/media/files/proofs/pickup.jpg").build());
        assertEquals(OrderStatus.IN_TRANSIT, inTransit.getStatus());

        OtpDisplayResponse deliveryOtp = deliveryService.getDeliveryOtp(buyer.getId(), primaryOrderId);
        OrderDto completed = deliveryService.verifyDelivery(commuter.getId(), primaryOrderId,
                VerifyOtpRequest.builder().otp(deliveryOtp.getOtp()).photoUrl("/api/media/files/proofs/drop.jpg").build());
        assertEquals(OrderStatus.COMPLETED, completed.getStatus());

        WalletDto seller1Wallet = walletService.getWallet(seller1.getId());
        WalletDto commuterWallet = walletService.getWallet(commuter.getId());
        assertTrue(seller1Wallet.getAvailableBalance().compareTo(new BigDecimal("1250.00")) == 0);
        assertTrue(commuterWallet.getAvailableBalance().compareTo(new BigDecimal("1000.00")) > 0);
    }

    private User saveUser(String email, Role role) {
        User user = User.builder()
                .fullName("TC " + role.name())
                .email(email)
                .phone("+919900112233")
                .passwordHash("encoded_hash")
                .kycStatus(KycStatus.VERIFIED)
                .trustScore(90)
                .completedTripsCount(12)
                .isSuspended(false)
                .build();
        user.setRoleSet(Set.of(role));
        user = userRepository.save(user);
        walletService.getOrCreateWalletEntity(user.getId());
        return user;
    }
}
