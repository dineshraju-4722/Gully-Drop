package com.gullydrop.config;

import com.gullydrop.dto.tracking.GpsLocationDto;
import com.gullydrop.entity.*;
import com.gullydrop.enums.*;
import com.gullydrop.repository.*;
import com.gullydrop.service.DeliveryService;
import com.gullydrop.service.GpsTrackingService;
import com.gullydrop.spatial.GeometryUtils;
import org.locationtech.jts.geom.Coordinate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Component
@Profile("!prod")
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final WalletRepository walletRepository;
    private final WalletLedgerRepository walletLedgerRepository;
    private final ProductRepository productRepository;
    private final CommuterTripRepository commuterTripRepository;
    private final OrderRepository orderRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final DeliveryService deliveryService;
    private final GpsTrackingService gpsTrackingService;
    private final PasswordEncoder passwordEncoder;
    private ReviewRepository reviewRepository;

    @Autowired(required = false)
    public void setReviewRepository(ReviewRepository reviewRepository) {
        this.reviewRepository = reviewRepository;
    }

    public DataInitializer(
            UserRepository userRepository,
            WalletRepository walletRepository,
            WalletLedgerRepository walletLedgerRepository,
            ProductRepository productRepository,
            CommuterTripRepository commuterTripRepository,
            OrderRepository orderRepository,
            ChatMessageRepository chatMessageRepository,
            DeliveryService deliveryService,
            GpsTrackingService gpsTrackingService,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.walletRepository = walletRepository;
        this.walletLedgerRepository = walletLedgerRepository;
        this.productRepository = productRepository;
        this.commuterTripRepository = commuterTripRepository;
        this.orderRepository = orderRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.deliveryService = deliveryService;
        this.gpsTrackingService = gpsTrackingService;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        seedUsersAndWallets();
        seedProducts();
        backfillSeededProductImages();
        seedCommuterTrips();
        seedRealisticOrdersAndChat();
        seedDemoProductReviews();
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

        if (!userRepository.existsByEmail("admin@gullydrop.com")) {
            User admin = User.builder()
                    .fullName("Priya Platform Admin")
                    .email("admin@gullydrop.com")
                    .phone("9876500000")
                    .passwordHash(passwordEncoder.encode("Password123!"))
                    .roles("ADMIN,BUYER")
                    .kycStatus(KycStatus.VERIFIED)
                    .trustScore(100)
                    .completedTripsCount(0)
                    .build();
            User savedAdmin = userRepository.save(admin);
            createWalletWithBalance(savedAdmin, new BigDecimal("5000.00"));
            log.info("Seeded demo admin: {}", savedAdmin.getEmail());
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
        if (productRepository.count() < 10) {
            User seller = userRepository.findByEmail("seller@gullydrop.com").orElse(null);
            if (seller == null) return;

            List<Product> catalog = List.of(
                    Product.builder()
                            .seller(seller)
                            .title("Artisan Sourdough Bread")
                            .description("Freshly baked crusty sourdough loaf from wood fired oven.")
                            .price(new BigDecimal("220.00"))
                            .category("Bakery")
                            .packageTier(PackageTier.BACKPACK)
                            .maxTransitMinutes(45)
                            .pickupLocation(GeometryUtils.createPoint(77.6066, 12.9756))
                            .pickupAddress("MG Road Metro Station, Bengaluru")
                            .isAvailable(true)
                            .build(),

                    Product.builder()
                            .seller(seller)
                            .title("Wireless Mechanical Keyboard")
                            .description("Compact 75% mechanical keyboard with braided USB cable.")
                            .price(new BigDecimal("750.00"))
                            .category("Electronics")
                            .packageTier(PackageTier.TWO_WHEELER_FOOTBOARD)
                            .maxTransitMinutes(60)
                            .pickupLocation(GeometryUtils.createPoint(77.6412, 12.9719))
                            .pickupAddress("100ft Road, Indiranagar, Bengaluru")
                            .isAvailable(true)
                            .build(),

                    Product.builder()
                            .seller(seller)
                            .title("Organic Arabica Coffee Beans")
                            .description("500g roasted single-estate beans from Chikmagalur.")
                            .price(new BigDecimal("420.00"))
                            .category("Groceries")
                            .packageTier(PackageTier.BACKPACK)
                            .maxTransitMinutes(60)
                            .pickupLocation(GeometryUtils.createPoint(77.6245, 12.9352))
                            .pickupAddress("Sony World Junction, Koramangala, Bengaluru")
                            .isAvailable(true)
                            .build(),

                    Product.builder()
                            .seller(seller)
                            .title("Belgian Chocolate Croissants (Pack of 4)")
                            .description("Flaky butter croissants filled with 70% dark Belgian cocoa.")
                            .price(new BigDecimal("340.00"))
                            .category("Bakery")
                            .packageTier(PackageTier.BACKPACK)
                            .maxTransitMinutes(45)
                            .pickupLocation(GeometryUtils.createPoint(77.6030, 12.9750))
                            .pickupAddress("Church Street, Bengaluru")
                            .isAvailable(true)
                            .build(),

                    Product.builder()
                            .seller(seller)
                            .title("Farm-Fresh Alphonso Mango Crate (3kg)")
                            .description("Direct from Ratnagiri orchard, naturally ripened sweet mangoes.")
                            .price(new BigDecimal("650.00"))
                            .category("Groceries")
                            .packageTier(PackageTier.TWO_WHEELER_FOOTBOARD)
                            .maxTransitMinutes(90)
                            .pickupLocation(GeometryUtils.createPoint(77.6389, 12.9116))
                            .pickupAddress("HSR Layout Sector 1, Bengaluru")
                            .isAvailable(true)
                            .build(),

                    Product.builder()
                            .seller(seller)
                            .title("ANC Studio Wireless Earbuds")
                            .description("Hi-Fi sound with active noise cancellation and wireless charging case.")
                            .price(new BigDecimal("1299.00"))
                            .category("Electronics")
                            .packageTier(PackageTier.BACKPACK)
                            .maxTransitMinutes(60)
                            .pickupLocation(GeometryUtils.createPoint(77.7380, 12.9863))
                            .pickupAddress("ITPL Main Road, Whitefield, Bengaluru")
                            .isAvailable(true)
                            .build(),

                    Product.builder()
                            .seller(seller)
                            .title("Heavy Duty Dual Monitor Desk Arm")
                            .description("Gas spring ergonomic mount supporting dual 32-inch displays.")
                            .price(new BigDecimal("1850.00"))
                            .category("Electronics")
                            .packageTier(PackageTier.CAR_TRUNK)
                            .maxTransitMinutes(120)
                            .pickupLocation(GeometryUtils.createPoint(77.6762, 12.9260))
                            .pickupAddress("EcoSpace Business Park, Bellandur, Bengaluru")
                            .isAvailable(true)
                            .build(),

                    Product.builder()
                            .seller(seller)
                            .title("Emergency First-Aid Kit & Pulse Oximeter")
                            .description("Comprehensive medical trauma essentials with CE-certified oximeter.")
                            .price(new BigDecimal("520.00"))
                            .category("Pharmacy")
                            .packageTier(PackageTier.BACKPACK)
                            .maxTransitMinutes(30)
                            .pickupLocation(GeometryUtils.createPoint(77.5841, 12.9298))
                            .pickupAddress("Jayanagar 4th Block Complex, Bengaluru")
                            .isAvailable(true)
                            .build(),

                    Product.builder()
                            .seller(seller)
                            .title("Notarized Legal Affidavit Envelopes")
                            .description("Urgent sealed court filing documentation, water-resistant pouch.")
                            .price(new BigDecimal("180.00"))
                            .category("Documents")
                            .packageTier(PackageTier.BACKPACK)
                            .maxTransitMinutes(45)
                            .pickupLocation(GeometryUtils.createPoint(77.5908, 12.9797))
                            .pickupAddress("High Court Gate, Vidhana Soudha, Bengaluru")
                            .isAvailable(true)
                            .build(),

                    Product.builder()
                            .seller(seller)
                            .title("Handcrafted Terracotta Bonsai Planter")
                            .description("Glazed artisan ceramic pot with drainage tray for indoor succulents.")
                            .price(new BigDecimal("460.00"))
                            .category("Gifts")
                            .packageTier(PackageTier.TWO_WHEELER_FOOTBOARD)
                            .maxTransitMinutes(90)
                            .pickupLocation(GeometryUtils.createPoint(77.5701, 13.0031))
                            .pickupAddress("8th Cross, Malleshwaram, Bengaluru")
                            .isAvailable(true)
                            .build()
            );

            // Save non-existing
            for (Product p : catalog) {
                if (!productRepository.existsByTitle(p.getTitle())) {
                    productRepository.save(p);
                }
            }
            log.info("Populated rich 10-item product catalog");
        }
    }

    private void seedCommuterTrips() {
        User commuter = userRepository.findByEmail("commuter@gullydrop.com").orElse(null);
        if (commuter == null) return;

        if (commuterTripRepository.count() < 3) {
            // Corridor 1: MG Road to Koramangala
            List<Coordinate> c1 = List.of(
                    new Coordinate(77.5946, 12.9716),
                    new Coordinate(77.6066, 12.9650),
                    new Coordinate(77.6180, 12.9500),
                    new Coordinate(77.6245, 12.9352)
            );
            CommuterTrip t1 = CommuterTrip.builder()
                    .commuter(commuter)
                    .originPoint(GeometryUtils.createPoint(77.5946, 12.9716))
                    .destinationPoint(GeometryUtils.createPoint(77.6245, 12.9352))
                    .routePath(GeometryUtils.createLineString(c1))
                    .departureTime(Instant.now().plus(1, ChronoUnit.HOURS))
                    .maxDetourMinutes(20)
                    .availableCapacityTier(PackageTier.BACKPACK)
                    .status(TripStatus.OPEN)
                    .build();

            // Corridor 2: Indiranagar to Whitefield
            List<Coordinate> c2 = List.of(
                    new Coordinate(77.6412, 12.9719),
                    new Coordinate(77.6700, 12.9750),
                    new Coordinate(77.7000, 12.9800),
                    new Coordinate(77.7380, 12.9863)
            );
            CommuterTrip t2 = CommuterTrip.builder()
                    .commuter(commuter)
                    .originPoint(GeometryUtils.createPoint(77.6412, 12.9719))
                    .destinationPoint(GeometryUtils.createPoint(77.7380, 12.9863))
                    .routePath(GeometryUtils.createLineString(c2))
                    .departureTime(Instant.now().plus(2, ChronoUnit.HOURS))
                    .maxDetourMinutes(25)
                    .availableCapacityTier(PackageTier.TWO_WHEELER_FOOTBOARD)
                    .status(TripStatus.OPEN)
                    .build();

            // Corridor 3: HSR Layout to Electronic City
            List<Coordinate> c3 = List.of(
                    new Coordinate(77.6389, 12.9116),
                    new Coordinate(77.6500, 12.8800),
                    new Coordinate(77.6780, 12.8452)
            );
            CommuterTrip t3 = CommuterTrip.builder()
                    .commuter(commuter)
                    .originPoint(GeometryUtils.createPoint(77.6389, 12.9116))
                    .destinationPoint(GeometryUtils.createPoint(77.6780, 12.8452))
                    .routePath(GeometryUtils.createLineString(c3))
                    .departureTime(Instant.now().plus(3, ChronoUnit.HOURS))
                    .maxDetourMinutes(15)
                    .availableCapacityTier(PackageTier.CAR_TRUNK)
                    .status(TripStatus.OPEN)
                    .build();

            commuterTripRepository.saveAll(List.of(t1, t2, t3));
            log.info("Populated 3 active commute corridors");
        }
    }

    private void seedRealisticOrdersAndChat() {
        if (orderRepository.count() >= 4) return;

        User buyer = userRepository.findByEmail("buyer@gullydrop.com").orElse(null);
        User seller = userRepository.findByEmail("seller@gullydrop.com").orElse(null);
        User commuter = userRepository.findByEmail("commuter@gullydrop.com").orElse(null);
        if (buyer == null || seller == null || commuter == null) return;

        List<Product> products = productRepository.findAll();
        if (products.size() < 4) return;

        List<CommuterTrip> trips = commuterTripRepository.findAll();
        CommuterTrip activeTrip = trips.isEmpty() ? null : trips.get(0);

        // 1. Order in CREATED status (Awaiting matching along corridor)
        Order o1 = Order.builder()
                .buyer(buyer)
                .seller(seller)
                .product(products.get(2)) // Organic Coffee
                .dropLocation(GeometryUtils.createPoint(77.6430, 12.9730))
                .dropAddress("12th Main Road, Indiranagar, Bengaluru")
                .itemAmount(products.get(2).getPrice())
                .deliveryFee(new BigDecimal("40.00"))
                .status(OrderStatus.CREATED)
                .build();
        orderRepository.save(o1);

        // 2. Order in MATCHED status (Commuter assigned, seller has Pickup OTP card visible)
        String plainPickupOtp = "234567";
        String plainDeliveryOtp = "765432";
        Order o2 = Order.builder()
                .buyer(buyer)
                .seller(seller)
                .commuter(commuter)
                .trip(activeTrip)
                .product(products.get(3)) // Croissants
                .dropLocation(GeometryUtils.createPoint(77.6200, 12.9400))
                .dropAddress("5th Block, Koramangala, Bengaluru")
                .itemAmount(products.get(3).getPrice())
                .deliveryFee(new BigDecimal("45.00"))
                .status(OrderStatus.MATCHED)
                .pickupOtpHash(passwordEncoder.encode(plainPickupOtp))
                .deliveryOtpHash(passwordEncoder.encode(plainDeliveryOtp))
                .build();
        Order savedO2 = orderRepository.save(o2);
        deliveryService.storeOtps(savedO2.getId(), plainPickupOtp, plainDeliveryOtp);

        // 3. Order in IN_TRANSIT status (Picked up, live tracking & chat active, buyer has Delivery OTP)
        String plainPickupOtp3 = "345678";
        String plainDeliveryOtp3 = "876543";
        Order o3 = Order.builder()
                .buyer(buyer)
                .seller(seller)
                .commuter(commuter)
                .trip(activeTrip)
                .product(products.get(1)) // Keyboard
                .dropLocation(GeometryUtils.createPoint(77.7380, 12.9863))
                .dropAddress("Prestige Shantiniketan, Whitefield, Bengaluru")
                .itemAmount(products.get(1).getPrice())
                .deliveryFee(new BigDecimal("50.00"))
                .status(OrderStatus.IN_TRANSIT)
                .pickupOtpHash(passwordEncoder.encode(plainPickupOtp3))
                .deliveryOtpHash(passwordEncoder.encode(plainDeliveryOtp3))
                .pickupPhotoUrl("/api/media/files/proofs/sample_pickup_box.png")
                .build();
        Order savedO3 = orderRepository.save(o3);
        deliveryService.storeOtps(savedO3.getId(), plainPickupOtp3, plainDeliveryOtp3);

        // Seed real-time GPS location for Order 3 in Redis
        GpsLocationDto liveLoc = GpsLocationDto.builder()
                .commuterId(commuter.getId())
                .orderId(savedO3.getId())
                .latitude(12.9750)
                .longitude(77.6800)
                .speed(42.5)
                .heading(85.0)
                .accuracy(4.0)
                .timestamp(Instant.now())
                .build();
        gpsTrackingService.updateLocation(commuter.getId(), savedO3.getId(), liveLoc);

        // Seed Chat Messages on Order 3
        ChatMessage m1 = ChatMessage.builder()
                .order(savedO3)
                .sender(seller)
                .messageText("Package has been securely packed with bubble wrap and handed to Vikram!")
                .build();
        ChatMessage m2 = ChatMessage.builder()
                .order(savedO3)
                .sender(commuter)
                .messageText("On my way along Old Airport Road! Estimated delivery in 20 minutes.")
                .build();
        ChatMessage m3 = ChatMessage.builder()
                .order(savedO3)
                .sender(buyer)
                .messageText("Sounds great Vikram! I will be waiting at the tower reception with the Delivery OTP.")
                .build();
        chatMessageRepository.saveAll(List.of(m1, m2, m3));

        // 4. Order in COMPLETED status (Settled payouts)
        Order o4 = Order.builder()
                .buyer(buyer)
                .seller(seller)
                .commuter(commuter)
                .trip(activeTrip)
                .product(products.get(0)) // Sourdough
                .dropLocation(GeometryUtils.createPoint(77.6100, 12.9600))
                .dropAddress("Richmond Town, Bengaluru")
                .itemAmount(products.get(0).getPrice())
                .deliveryFee(new BigDecimal("35.00"))
                .status(OrderStatus.COMPLETED)
                .pickupPhotoUrl("/api/media/files/proofs/sample_pickup_box.png")
                .deliveryPhotoUrl("/api/media/files/proofs/sample_delivery_doorstep.png")
                .build();
        orderRepository.save(o4);

        log.info("Populated demo orders across CREATED, MATCHED, IN_TRANSIT, and COMPLETED states with live GPS & Chat");
    }

    private void backfillSeededProductImages() {
        Map<String, String> seededImages = Map.ofEntries(
                Map.entry("Artisan Sourdough Bread", "/images/products/sourdough-bread.jpg"),
                Map.entry("Wireless Mechanical Keyboard", "/images/products/mechanical-keyboard.jpg"),
                Map.entry("Organic Arabica Coffee Beans", "/images/products/coffee-beans.jpg"),
                Map.entry("Belgian Chocolate Croissants (Pack of 4)", "/images/products/chocolate-croissants.jpg"),
                Map.entry("Farm-Fresh Alphonso Mango Crate (3kg)", "/images/products/alphonso-mangoes.jpg"),
                Map.entry("ANC Studio Wireless Earbuds", "/images/products/wireless-earbuds.jpg"),
                Map.entry("Heavy Duty Dual Monitor Desk Arm", "/images/products/monitor-arm.jpg"),
                Map.entry("Emergency First-Aid Kit & Pulse Oximeter", "/images/products/first-aid-kit.jpg"),
                Map.entry("Notarized Legal Affidavit Envelopes", "/images/products/legal-envelopes.jpg"),
                Map.entry("Handcrafted Terracotta Bonsai Planter", "/images/products/bonsai-planter.jpg")
        );

        int updated = 0;
        for (Product product : productRepository.findAll()) {
            String img = seededImages.get(product.getTitle());
            if (img != null && (product.getImageUrl() == null || product.getImageUrl().isBlank())) {
                product.setImageUrl(img);
                productRepository.save(product);
                updated++;
            }
        }
        if (updated > 0) {
            log.info("Backfilled studio product images on {} catalog items", updated);
        }
    }

    private void seedDemoProductReviews() {
        if (reviewRepository == null) {
            return;
        }
        User buyer = userRepository.findByEmail("buyer@gullydrop.com").orElse(null);
        User commuter = userRepository.findByEmail("commuter@gullydrop.com").orElse(null);
        if (buyer == null) {
            return;
        }

        List<SeedReviewSpec> specs = List.of(
                new SeedReviewSpec("Artisan Sourdough Bread", 5, "Warm crusty loaf straight from the morning bake, delivered crisp."),
                new SeedReviewSpec("Organic Arabica Coffee Beans", 5, "Fresh roast aroma and rich chocolate crema in espresso."),
                new SeedReviewSpec("Wireless Mechanical Keyboard", 5, "Tactile keycaps feel solid and commuter packed it safely."),
                new SeedReviewSpec("Belgian Chocolate Croissants (Pack of 4)", 4, "Flaky layers with generous dark cocoa filling."),
                new SeedReviewSpec("Farm-Fresh Alphonso Mango Crate (3kg)", 5, "Naturally sweet Devgad-style aroma and zero bruising."),
                new SeedReviewSpec("ANC Studio Wireless Earbuds", 4, "Clear call isolation on metro rides and compact pocket case."),
                new SeedReviewSpec("Emergency First-Aid Kit & Pulse Oximeter", 5, "Sealed sterile supplies with working calibrated oximeter."),
                new SeedReviewSpec("Handcrafted Terracotta Bonsai Planter", 5, "Clean glazing and sturdy drainage saucer, arrived intact.")
        );

        List<Order> allOrders = orderRepository.findAll();
        int seededReviews = 0;
        for (SeedReviewSpec spec : specs) {
            Product product = productRepository.findAll().stream()
                    .filter(p -> spec.title().equals(p.getTitle()))
                    .findFirst()
                    .orElse(null);
            if (product == null) {
                continue;
            }
            if (!reviewRepository.findByProductIdAndReviewTypeOrderByCreatedAtDesc(product.getId(), ReviewType.PRODUCT).isEmpty()) {
                continue;
            }

            Order completedOrder = allOrders.stream()
                    .filter(o -> o.getProduct() != null
                            && product.getId().equals(o.getProduct().getId())
                            && o.getBuyer() != null
                            && buyer.getId().equals(o.getBuyer().getId())
                            && (o.getStatus() == OrderStatus.COMPLETED || o.getStatus() == OrderStatus.DELIVERED))
                    .findFirst()
                    .orElse(null);

            if (completedOrder == null) {
                completedOrder = orderRepository.save(Order.builder()
                        .buyer(buyer)
                        .seller(product.getSeller())
                        .commuter(commuter)
                        .product(product)
                        .dropLocation(GeometryUtils.createPoint(77.6245, 12.9352))
                        .dropAddress("80 Feet Road, Koramangala 4th Block, Bengaluru")
                        .itemAmount(product.getPrice())
                        .deliveryFee(new BigDecimal("40.00"))
                        .status(OrderStatus.COMPLETED)
                        .build());
                allOrders.add(completedOrder);
            }

            if (!reviewRepository.existsByOrderIdAndReviewerIdAndReviewType(completedOrder.getId(), buyer.getId(), ReviewType.PRODUCT)) {
                reviewRepository.save(Review.builder()
                        .order(completedOrder)
                        .reviewer(buyer)
                        .reviewType(ReviewType.PRODUCT)
                        .product(product)
                        .rating(spec.rating())
                        .comment(spec.comment())
                        .build());
                seededReviews++;
            }

            List<Review> productReviews = reviewRepository.findByProductIdAndReviewTypeOrderByCreatedAtDesc(product.getId(), ReviewType.PRODUCT);
            double avg = productReviews.stream().mapToInt(Review::getRating).average().orElse(0.0);
            product.setAverageRating(BigDecimal.valueOf(avg).setScale(2, RoundingMode.HALF_UP));
            product.setReviewCount(productReviews.size());
            productRepository.save(product);
        }
        if (seededReviews > 0) {
            log.info("Seeded {} verified product ratings & reviews for marketplace showcase", seededReviews);
        }
    }

    private record SeedReviewSpec(String title, int rating, String comment) {}
}
