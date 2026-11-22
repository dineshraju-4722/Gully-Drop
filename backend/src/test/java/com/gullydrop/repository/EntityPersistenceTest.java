package com.gullydrop.repository;

import com.gullydrop.entity.*;
import com.gullydrop.enums.*;
import com.gullydrop.spatial.GeometryUtils;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.LineString;
import org.locationtech.jts.geom.Point;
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
class EntityPersistenceTest {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private WalletRepository walletRepository;

    @Autowired
    private WalletLedgerRepository walletLedgerRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CommuterTripRepository commuterTripRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Test
    @DisplayName("Should successfully persist and retrieve all six core entities with spatial JTS geometries")
    void testCoreEntitiesPersistenceAndSpatialMappings() {
        // 1. Create and persist User (Seller)
        User seller = User.builder()
                .fullName("Ramesh Stores")
                .email("ramesh@gullydrop.test")
                .phone("+919876543210")
                .passwordHash("$2a$10$hashedpasswordforentitytest")
                .kycStatus(KycStatus.VERIFIED)
                .trustScore(85)
                .completedTripsCount(0)
                .build();
        seller.setRoleSet(Set.of(Role.SELLER, Role.BUYER));
        seller = userRepository.save(seller);
        assertNotNull(seller.getId());
        assertTrue(seller.hasRole(Role.SELLER));

        // 2. Create and persist User (Buyer)
        User buyer = User.builder()
                .fullName("Priya Sharma")
                .email("priya@gullydrop.test")
                .phone("+919876543211")
                .passwordHash("$2a$10$hashedpasswordforentitytest2")
                .kycStatus(KycStatus.UNVERIFIED)
                .build();
        buyer.setRoleSet(Set.of(Role.BUYER));
        buyer = userRepository.save(buyer);
        assertNotNull(buyer.getId());

        // 3. Create and persist User (Commuter)
        User commuter = User.builder()
                .fullName("Arun Techie")
                .email("arun@gullydrop.test")
                .phone("+919876543212")
                .passwordHash("$2a$10$hashedpasswordforentitytest3")
                .kycStatus(KycStatus.VERIFIED)
                .trustScore(70)
                .completedTripsCount(12)
                .build();
        commuter.setRoleSet(Set.of(Role.COMMUTER));
        commuter = userRepository.save(commuter);
        assertNotNull(commuter.getId());

        // 4. Create and persist Wallet for Buyer
        Wallet buyerWallet = Wallet.builder()
                .user(buyer)
                .availableBalance(new BigDecimal("1000.00"))
                .lockedEscrowBalance(BigDecimal.ZERO)
                .build();
        buyerWallet = walletRepository.save(buyerWallet);
        assertNotNull(buyerWallet.getId());
        assertEquals(0L, buyerWallet.getVersion());

        // 5. Create and persist WalletLedger
        WalletLedger ledger = WalletLedger.builder()
                .wallet(buyerWallet)
                .amount(new BigDecimal("1000.00"))
                .transactionType(TransactionType.TOP_UP)
                .referenceNote("Demo initial top-up")
                .build();
        ledger = walletLedgerRepository.save(ledger);
        assertNotNull(ledger.getId());

        // 6. Create and persist Product with JTS Point (Koramangala, Bengaluru: 77.6200, 12.9352)
        Point pickupPoint = GeometryUtils.createPoint(77.6200, 12.9352);
        Product product = Product.builder()
                .seller(seller)
                .title("Organic Filter Coffee Pack (500g)")
                .description("Freshly roasted Chikmagalur coffee beans")
                .price(new BigDecimal("350.00"))
                .category("Groceries")
                .packageTier(PackageTier.BACKPACK)
                .maxTransitMinutes(45)
                .pickupLocation(pickupPoint)
                .pickupAddress("5th Block, Koramangala, Bengaluru")
                .isAvailable(true)
                .build();
        product = productRepository.save(product);
        assertNotNull(product.getId());
        assertEquals(4326, product.getPickupLocation().getSRID());
        assertEquals(77.6200, product.getPickupLocation().getX(), 0.0001);
        assertEquals(12.9352, product.getPickupLocation().getY(), 0.0001);

        // 7. Create and persist CommuterTrip with JTS LineString (Koramangala to Indiranagar)
        Point origin = GeometryUtils.createPoint(77.6150, 12.9300);
        Point destination = GeometryUtils.createPoint(77.6400, 12.9780);
        LineString routePath = GeometryUtils.createLineString(List.of(
                new Coordinate(77.6150, 12.9300),
                new Coordinate(77.6250, 12.9500),
                new Coordinate(77.6400, 12.9780)
        ));
        CommuterTrip trip = CommuterTrip.builder()
                .commuter(commuter)
                .originPoint(origin)
                .destinationPoint(destination)
                .routePath(routePath)
                .departureTime(Instant.now().plusSeconds(3600))
                .maxDetourMinutes(20)
                .availableCapacityTier(PackageTier.TWO_WHEELER_FOOTBOARD)
                .status(TripStatus.OPEN)
                .build();
        trip = commuterTripRepository.save(trip);
        assertNotNull(trip.getId());
        assertEquals(4326, trip.getRoutePath().getSRID());
        assertEquals(3, trip.getRoutePath().getNumPoints());

        // 8. Create and persist Order with JTS Drop Point (Indiranagar 100ft Rd: 77.6420, 12.9750)
        Point dropPoint = GeometryUtils.createPoint(77.6420, 12.9750);
        Order order = Order.builder()
                .buyer(buyer)
                .seller(seller)
                .commuter(commuter)
                .trip(trip)
                .product(product)
                .dropLocation(dropPoint)
                .dropAddress("100 Feet Rd, Indiranagar, Bengaluru")
                .itemAmount(new BigDecimal("350.00"))
                .deliveryFee(new BigDecimal("50.00"))
                .status(OrderStatus.CREATED)
                .pickupOtpHash("$2a$10$hashedpickupotp")
                .deliveryOtpHash("$2a$10$hasheddeliveryotp")
                .build();
        order = orderRepository.save(order);
        assertNotNull(order.getId());
        assertEquals(OrderStatus.CREATED, order.getStatus());
        assertEquals(4326, order.getDropLocation().getSRID());

        // 9. Query tests
        List<Product> availableProducts = productRepository.findByIsAvailableTrue();
        assertFalse(availableProducts.isEmpty());

        List<Order> buyerOrders = orderRepository.findByBuyerId(buyer.getId());
        assertEquals(1, buyerOrders.size());

        List<CommuterTrip> openTrips = commuterTripRepository.findByStatus(TripStatus.OPEN);
        assertFalse(openTrips.isEmpty());

        List<WalletLedger> ledgerEntries = walletLedgerRepository.findByWalletIdOrderByCreatedAtDesc(buyerWallet.getId());
        assertEquals(1, ledgerEntries.size());
    }
}
