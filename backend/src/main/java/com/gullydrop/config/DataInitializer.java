package com.gullydrop.config;

import com.gullydrop.entity.CommuterTrip;
import com.gullydrop.entity.Product;
import com.gullydrop.entity.User;
import com.gullydrop.entity.Wallet;
import com.gullydrop.entity.WalletLedger;
import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.enums.Role;
import com.gullydrop.enums.TransactionType;
import com.gullydrop.enums.TripStatus;
import com.gullydrop.repository.CommuterTripRepository;
import com.gullydrop.repository.ProductRepository;
import com.gullydrop.repository.UserRepository;
import com.gullydrop.repository.WalletLedgerRepository;
import com.gullydrop.repository.WalletRepository;
import com.gullydrop.spatial.GeometryUtils;
import org.locationtech.jts.geom.Coordinate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final WalletRepository walletRepository;
    private final WalletLedgerRepository walletLedgerRepository;
    private final ProductRepository productRepository;
    private final CommuterTripRepository commuterTripRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(
            UserRepository userRepository,
            WalletRepository walletRepository,
            WalletLedgerRepository walletLedgerRepository,
            ProductRepository productRepository,
            CommuterTripRepository commuterTripRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.walletRepository = walletRepository;
        this.walletLedgerRepository = walletLedgerRepository;
        this.productRepository = productRepository;
        this.commuterTripRepository = commuterTripRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        seedUsersAndWallets();
        seedProducts();
        seedCommuterTrips();
    }

    private void seedUsersAndWallets() {
        if (!userRepository.existsByEmail("buyer@gullydrop.com")) {
            User buyer = User.builder()
                    .fullName("Rahul Buyer")
                    .email("buyer@gullydrop.com")
                    .phone("9876500001")
                    .passwordHash(passwordEncoder.encode("Password123!"))
                    .roles("BUYER,SELLER,COMMUTER")
                    .kycStatus(KycStatus.VERIFIED)
                    .trustScore(80)
                    .completedTripsCount(6)
                    .build();
            User savedBuyer = userRepository.save(buyer);
            createWalletWithBalance(savedBuyer, new BigDecimal("2500.00"));
            log.info("Seeded demo buyer: {}", savedBuyer.getEmail());
        }

        if (!userRepository.existsByEmail("seller@gullydrop.com")) {
            User seller = User.builder()
                    .fullName("Fresh Corner Bakery")
                    .email("seller@gullydrop.com")
                    .phone("9876500002")
                    .passwordHash(passwordEncoder.encode("Password123!"))
                    .roles("SELLER,BUYER")
                    .kycStatus(KycStatus.VERIFIED)
                    .trustScore(90)
                    .completedTripsCount(12)
                    .build();
            User savedSeller = userRepository.save(seller);
            createWalletWithBalance(savedSeller, new BigDecimal("1500.00"));
            log.info("Seeded demo seller: {}", savedSeller.getEmail());
        }

        if (!userRepository.existsByEmail("commuter@gullydrop.com")) {
            User commuter = User.builder()
                    .fullName("Vikram Commuter")
                    .email("commuter@gullydrop.com")
                    .phone("9876500003")
                    .passwordHash(passwordEncoder.encode("Password123!"))
                    .roles("COMMUTER,BUYER")
                    .kycStatus(KycStatus.VERIFIED)
                    .trustScore(75)
                    .completedTripsCount(8)
                    .build();
            User savedCommuter = userRepository.save(commuter);
            createWalletWithBalance(savedCommuter, new BigDecimal("1000.00"));
            log.info("Seeded demo commuter: {}", savedCommuter.getEmail());
        }
    }

    private void createWalletWithBalance(User user, BigDecimal balance) {
        Wallet wallet = Wallet.builder()
                .user(user)
                .availableBalance(balance)
                .lockedEscrowBalance(BigDecimal.ZERO)
                .build();
        Wallet savedWallet = walletRepository.save(wallet);

        WalletLedger ledger = WalletLedger.builder()
                .wallet(savedWallet)
                .amount(balance)
                .transactionType(TransactionType.TOP_UP)
                .referenceNote("Demo initial test balance")
                .build();
        walletLedgerRepository.save(ledger);
    }

    private void seedProducts() {
        if (productRepository.count() == 0) {
            User seller = userRepository.findByEmail("seller@gullydrop.com").orElse(null);
            if (seller == null) return;

            Product p1 = Product.builder()
                    .seller(seller)
                    .title("Artisan Sourdough Bread")
                    .description("Freshly baked crusty sourdough loaf from wood fired oven.")
                    .price(new BigDecimal("220.00"))
                    .category("Bakery")
                    .packageTier(PackageTier.BACKPACK)
                    .maxTransitMinutes(45)
                    .pickupLocation(GeometryUtils.createPoint(77.6066, 12.9756)) // (lng, lat)
                    .pickupAddress("MG Road Metro Station, Bengaluru")
                    .isAvailable(true)
                    .build();

            Product p2 = Product.builder()
                    .seller(seller)
                    .title("Wireless Mechanical Keyboard")
                    .description("Compact 75% mechanical keyboard with braided USB cable.")
                    .price(new BigDecimal("750.00"))
                    .category("Electronics")
                    .packageTier(PackageTier.TWO_WHEELER_FOOTBOARD)
                    .maxTransitMinutes(60)
                    .pickupLocation(GeometryUtils.createPoint(77.6412, 12.9719)) // (lng, lat)
                    .pickupAddress("100ft Road, Indiranagar, Bengaluru")
                    .isAvailable(true)
                    .build();

            Product p3 = Product.builder()
                    .seller(seller)
                    .title("Organic Arabica Coffee Beans")
                    .description("500g roasted estate beans from Chikmagalur.")
                    .price(new BigDecimal("420.00"))
                    .category("Groceries")
                    .packageTier(PackageTier.BACKPACK)
                    .maxTransitMinutes(60)
                    .pickupLocation(GeometryUtils.createPoint(77.6245, 12.9352)) // (lng, lat)
                    .pickupAddress("Sony World Junction, Koramangala, Bengaluru")
                    .isAvailable(true)
                    .build();

            productRepository.saveAll(List.of(p1, p2, p3));
            log.info("Seeded initial demo store products");
        }
    }

    private void seedCommuterTrips() {
        if (commuterTripRepository.count() == 0) {
            User commuter = userRepository.findByEmail("commuter@gullydrop.com").orElse(null);
            if (commuter == null) return;

            // Route from MG Road to Koramangala
            List<Coordinate> routeCoords = List.of(
                    new Coordinate(77.5946, 12.9716),
                    new Coordinate(77.6066, 12.9650),
                    new Coordinate(77.6180, 12.9500),
                    new Coordinate(77.6245, 12.9352)
            );

            CommuterTrip trip = CommuterTrip.builder()
                    .commuter(commuter)
                    .originPoint(GeometryUtils.createPoint(77.5946, 12.9716))
                    .destinationPoint(GeometryUtils.createPoint(77.6245, 12.9352))
                    .routePath(GeometryUtils.createLineString(routeCoords))
                    .departureTime(Instant.now().plus(2, ChronoUnit.HOURS))
                    .maxDetourMinutes(20)
                    .availableCapacityTier(PackageTier.BACKPACK)
                    .status(TripStatus.OPEN)
                    .build();

            commuterTripRepository.save(trip);
            log.info("Seeded initial demo commuter route");
        }
    }
}
