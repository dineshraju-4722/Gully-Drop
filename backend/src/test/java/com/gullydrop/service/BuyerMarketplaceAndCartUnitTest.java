package com.gullydrop.service;

import com.gullydrop.dto.buyer.OrderReceiptDto;
import com.gullydrop.dto.buyer.ReviewRequest;
import com.gullydrop.dto.buyer.SavedAddressDto;
import com.gullydrop.dto.buyer.SavedAddressRequest;
import com.gullydrop.dto.cart.CartItemRequest;
import com.gullydrop.dto.cart.CartSummaryDto;
import com.gullydrop.dto.cart.CheckoutPreviewDto;
import com.gullydrop.dto.cart.CheckoutRequest;
import com.gullydrop.dto.cart.CheckoutResultDto;
import com.gullydrop.dto.product.StorefrontDto;
import com.gullydrop.dto.publicapi.DeliveryEstimateResponse;
import com.gullydrop.dto.wallet.WalletDto;
import com.gullydrop.entity.*;
import com.gullydrop.enums.*;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.repository.*;
import com.gullydrop.spatial.GeometryUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BuyerMarketplaceAndCartUnitTest {

    @Mock private CartItemRepository cartItemRepository;
    @Mock private ProductRepository productRepository;
    @Mock private UserRepository userRepository;
    @Mock private SavedAddressRepository savedAddressRepository;
    @Mock private OrderRepository orderRepository;
    @Mock private WalletService walletService;
    @Mock private DeliveryEstimateService deliveryEstimateService;
    @Mock private EscrowService escrowService;
    @Mock private DeliveryService deliveryService;
    @Mock private CommuterTripRepository commuterTripRepository;
    @Mock private UserService userService;
    @Mock private WalletLedgerRepository walletLedgerRepository;
    @Mock private SupportTicketRepository supportTicketRepository;
    @Mock private WishlistItemRepository wishlistItemRepository;
    @Mock private RecentlyViewedProductRepository recentlyViewedRepository;
    @Mock private ReviewRepository reviewRepository;
    @Mock private SellerStoreRepository sellerStoreRepository;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    private CartService cartService;
    private OrderService orderService;
    private BuyerEngagementService engagementService;
    private ProductService productService;

    private User buyer;
    private User sellerA;
    private User sellerB;
    private Product productA1;
    private Product productA2;
    private Product productB1;

    @BeforeEach
    void setUp() {
        cartService = new CartService(
                cartItemRepository, productRepository, userRepository, savedAddressRepository,
                orderRepository, walletService, deliveryEstimateService, escrowService,
                deliveryService, passwordEncoder);

        orderService = new OrderService(
                orderRepository, productRepository, userRepository, commuterTripRepository,
                escrowService, userService, deliveryService, passwordEncoder,
                walletLedgerRepository, supportTicketRepository);

        engagementService = new BuyerEngagementService(
                wishlistItemRepository, recentlyViewedRepository, savedAddressRepository,
                reviewRepository, supportTicketRepository, productRepository, orderRepository, userRepository);

        productService = new ProductService(
                productRepository, userRepository, reviewRepository, orderRepository, sellerStoreRepository);

        buyer = User.builder().id(10L).fullName("Rahul Buyer").email("b@test.com").roles("BUYER").build();
        sellerA = User.builder().id(20L).fullName("Roastery Koramangala").email("sa@test.com").roles("SELLER").kycStatus(KycStatus.VERIFIED).trustScore(80).build();
        sellerB = User.builder().id(30L).fullName("Indiranagar Reads").email("sb@test.com").roles("SELLER").kycStatus(KycStatus.VERIFIED).trustScore(85).build();

        productA1 = Product.builder()
                .id(101L).seller(sellerA).title("Filter Coffee Blend").category("Grocery")
                .price(new BigDecimal("250.00")).packageTier(PackageTier.BACKPACK)
                .stockQuantity(5).isAvailable(true)
                .pickupLocation(GeometryUtils.createPoint(77.6245, 12.9352)).pickupAddress("Koramangala 4th Block")
                .build();

        productA2 = Product.builder()
                .id(102L).seller(sellerA).title("Sourdough Loaf").category("Bakery")
                .price(new BigDecimal("150.00")).packageTier(PackageTier.BACKPACK)
                .stockQuantity(3).isAvailable(true)
                .pickupLocation(GeometryUtils.createPoint(77.6245, 12.9352)).pickupAddress("Koramangala 4th Block")
                .build();

        productB1 = Product.builder()
                .id(103L).seller(sellerB).title("Distributed Systems Handbook").category("Books")
                .price(new BigDecimal("600.00")).packageTier(PackageTier.TWO_WHEELER_FOOTBOARD)
                .stockQuantity(2).isAvailable(true)
                .pickupLocation(GeometryUtils.createPoint(77.6412, 12.9719)).pickupAddress("Indiranagar 100ft Rd")
                .build();
    }

    @Test
    void multiSellerCheckoutGroupsSellersReservesStockAndLocksEscrowAtomically() {
        CartItem item1 = CartItem.builder().id(1L).user(buyer).product(productA1).quantity(2).build();
        CartItem item2 = CartItem.builder().id(2L).user(buyer).product(productA2).quantity(1).build();
        CartItem item3 = CartItem.builder().id(3L).user(buyer).product(productB1).quantity(2).build();

        SavedAddress address = SavedAddress.builder()
                .id(5L).user(buyer).label("Home").recipientName("Rahul").phone("9876543210")
                .addressLine("HSR Layout Sector 1").latitude(12.9116).longitude(77.6389).isDefault(true).build();

        when(userRepository.findById(buyer.getId())).thenReturn(Optional.of(buyer));
        when(cartItemRepository.findByUserIdOrderByCreatedAtAsc(buyer.getId())).thenReturn(List.of(item1, item2, item3));
        when(savedAddressRepository.findByIdAndUserId(5L, buyer.getId())).thenReturn(Optional.of(address));

        when(deliveryEstimateService.estimateDeliveryFee(any())).thenReturn(
                DeliveryEstimateResponse.builder()
                        .suggestedDeliveryBounty(new BigDecimal("45.00"))
                        .estimatedTransitMinutes(18.0)
                        .routingSource("ROAD_FACTOR_ESTIMATE")
                        .build()
        );

        when(walletService.getWallet(buyer.getId()))
                .thenReturn(WalletDto.builder().availableBalance(new BigDecimal("5000.00")).build())
                .thenReturn(WalletDto.builder().availableBalance(new BigDecimal("3060.00")).build());

        when(productRepository.findById(101L)).thenReturn(Optional.of(productA1));
        when(productRepository.findById(102L)).thenReturn(Optional.of(productA2));
        when(productRepository.findById(103L)).thenReturn(Optional.of(productB1));

        AtomicLong orderIdSeq = new AtomicLong(1000L);
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(orderIdSeq.incrementAndGet());
            return o;
        });

        CheckoutResultDto result = cartService.checkout(buyer.getId(), CheckoutRequest.builder().addressId(5L).build());

        assertNotNull(result.getOrderGroupId());
        assertTrue(result.getOrderGroupId().startsWith("GD-GRP-"));
        assertEquals(3, result.getOrders().size());
        // Total item cost: (250*2) + (150*1) + (600*2) = 1850
        assertEquals(new BigDecimal("1850.00"), result.getTotalItemAmount());
        // Group A (45.00) + Group B (45.00) = 90.00
        assertEquals(new BigDecimal("90.00"), result.getTotalDeliveryFee());
        // Stock decremented atomically; productB1 hits 0 stock and flips isAvailable=false
        assertEquals(3, productA1.getStockQuantity());
        assertTrue(productA1.getIsAvailable());
        assertEquals(0, productB1.getStockQuantity());
        assertFalse(productB1.getIsAvailable());
        verify(escrowService, times(3)).lockOrderPayment(any(Order.class));
        verify(cartItemRepository).deleteByUserId(buyer.getId());
    }

    @Test
    void checkoutPreviewFlagsInsufficientBalanceWithoutMutatingStock() {
        CartItem item = CartItem.builder().id(1L).user(buyer).product(productB1).quantity(1).build();
        when(userRepository.findById(buyer.getId())).thenReturn(Optional.of(buyer));
        when(cartItemRepository.findByUserIdOrderByCreatedAtAsc(buyer.getId())).thenReturn(List.of(item));
        when(deliveryEstimateService.estimateDeliveryFee(any())).thenReturn(
                DeliveryEstimateResponse.builder()
                        .suggestedDeliveryBounty(new BigDecimal("50.00"))
                        .estimatedTransitMinutes(22.0)
                        .routingSource("OSRM_LIVE")
                        .build()
        );
        when(walletService.getWallet(buyer.getId()))
                .thenReturn(WalletDto.builder().availableBalance(new BigDecimal("200.00")).build());

        CheckoutPreviewDto preview = cartService.previewCheckout(buyer.getId(), CheckoutRequest.builder()
                .dropAddress("Indiranagar").dropLatitude(12.97).dropLongitude(77.64).build());

        assertFalse(preview.getSufficientBalance());
        assertFalse(preview.getCanCheckout());
        assertThrows(BadRequestException.class, () -> cartService.checkout(buyer.getId(), CheckoutRequest.builder()
                .dropAddress("Indiranagar").dropLatitude(12.97).dropLongitude(77.64).build()));
        verify(orderRepository, never()).save(any());
        verify(escrowService, never()).lockOrderPayment(any());
    }

    @Test
    void cancelOrderRestoresInventoryAndReceiptIncludesAuditTrail() {
        productA1.setStockQuantity(0);
        productA1.setIsAvailable(false);
        Order order = Order.builder()
                .id(77L).buyer(buyer).seller(sellerA).product(productA1).quantity(2)
                .itemAmount(new BigDecimal("500.00")).deliveryFee(new BigDecimal("40.00"))
                .dropAddress("HSR").status(OrderStatus.CREATED).build();

        when(orderRepository.findById(77L)).thenReturn(Optional.of(order));
        when(userRepository.findById(buyer.getId())).thenReturn(Optional.of(buyer));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));
        when(walletLedgerRepository.findByOrderId(77L)).thenReturn(List.of());

        orderService.cancelOrder(buyer.getId(), 77L, "Ordered wrong roast profile");

        verify(escrowService).refundOrderPayment(77L);
        assertEquals(2, productA1.getStockQuantity());
        assertTrue(productA1.getIsAvailable());
        assertEquals("Ordered wrong roast profile", order.getCancellationReason());

        OrderReceiptDto receipt = orderService.getOrderReceipt(buyer.getId(), 77L);
        assertEquals("GD-REC-000077", receipt.getReceiptNumber());
        assertEquals("Ordered wrong roast profile", receipt.getCancellationReason());
    }

    @Test
    void submittingProductAndSellerReviewsRecalculatesAggregates() {
        Order delivered = Order.builder()
                .id(88L).buyer(buyer).seller(sellerA).product(productA1)
                .status(OrderStatus.DELIVERED).build();

        when(orderRepository.findById(88L)).thenReturn(Optional.of(delivered));
        when(userRepository.findById(buyer.getId())).thenReturn(Optional.of(buyer));
        when(reviewRepository.existsByOrderIdAndReviewerIdAndReviewType(88L, buyer.getId(), ReviewType.PRODUCT)).thenReturn(false);
        when(reviewRepository.save(any(Review.class))).thenAnswer(inv -> {
            Review r = inv.getArgument(0);
            r.setId(1L);
            return r;
        });
        when(reviewRepository.findByProductIdAndReviewTypeOrderByCreatedAtDesc(productA1.getId(), ReviewType.PRODUCT))
                .thenReturn(List.of(
                        Review.builder().rating(5).build(),
                        Review.builder().rating(4).build()
                ));

        engagementService.submitReview(buyer.getId(), ReviewRequest.builder()
                .orderId(88L).reviewType(ReviewType.PRODUCT).rating(5).comment("Fresh aroma").build());

        assertEquals(new BigDecimal("4.50"), productA1.getAverageRating());
        assertEquals(2, productA1.getReviewCount());

        when(userRepository.findById(sellerA.getId())).thenReturn(Optional.of(sellerA));
        when(productRepository.findBySellerIdAndIsAvailableTrue(sellerA.getId())).thenReturn(List.of(productA1, productA2));
        when(reviewRepository.findByTargetUserIdAndReviewTypeOrderByCreatedAtDesc(sellerA.getId(), ReviewType.SELLER))
                .thenReturn(List.of(Review.builder().rating(5).build()));

        StorefrontDto storefront = productService.getStorefront(sellerA.getId());
        assertEquals("Roastery Koramangala", storefront.getSellerName());
        assertEquals(2, storefront.getProductCount());
        assertEquals(new BigDecimal("5.00"), storefront.getAverageSellerRating());
    }

    @Test
    void savedAddressesMaintainExclusiveDefaultFlag() {
        SavedAddress oldDefault = SavedAddress.builder()
                .id(1L).user(buyer).label("Office").recipientName("Rahul").phone("9876543210")
                .addressLine("MG Road").latitude(12.97).longitude(77.60).isDefault(true).build();

        when(userRepository.findById(buyer.getId())).thenReturn(Optional.of(buyer));
        when(savedAddressRepository.findByUserIdOrderByIsDefaultDescUpdatedAtDesc(buyer.getId())).thenReturn(List.of(oldDefault));
        when(savedAddressRepository.save(any(SavedAddress.class))).thenAnswer(inv -> {
            SavedAddress sa = inv.getArgument(0);
            sa.setId(2L);
            return sa;
        });

        SavedAddressDto created = engagementService.createAddress(buyer.getId(), SavedAddressRequest.builder()
                .label("Home").recipientName("Rahul").phone("9876543210")
                .addressLine("Indiranagar").latitude(12.9719).longitude(77.6412).isDefault(true).build());

        assertFalse(oldDefault.getIsDefault());
        assertTrue(created.getIsDefault());
        verify(savedAddressRepository).saveAll(List.of(oldDefault));
    }

    @Test
    void cartAddItemRejectsOwnProduct() {
        when(userRepository.findById(sellerA.getId())).thenReturn(Optional.of(sellerA));
        when(productRepository.findById(productA1.getId())).thenReturn(Optional.of(productA1));

        assertThrows(BadRequestException.class, () ->
                cartService.addItem(sellerA.getId(), CartItemRequest.builder().productId(productA1.getId()).quantity(1).build()));
    }

    @Test
    void eligibleProductReviewOrdersReturnOnlyUnreviewedCompletedOrdersForProduct() {
        Order reviewedCompleted = Order.builder()
                .id(201L).buyer(buyer).seller(sellerA).product(productA1).status(OrderStatus.COMPLETED)
                .dropLocation(GeometryUtils.createPoint(77.6245, 12.9352)).dropAddress("Drop 1")
                .itemAmount(new BigDecimal("250.00")).deliveryFee(new BigDecimal("40.00"))
                .build();
        Order unreviewedCompleted = Order.builder()
                .id(202L).buyer(buyer).seller(sellerA).product(productA1).status(OrderStatus.DELIVERED)
                .dropLocation(GeometryUtils.createPoint(77.6245, 12.9352)).dropAddress("Drop 2")
                .itemAmount(new BigDecimal("250.00")).deliveryFee(new BigDecimal("40.00"))
                .build();
        Order createdNotDelivered = Order.builder()
                .id(203L).buyer(buyer).seller(sellerA).product(productA1).status(OrderStatus.CREATED)
                .dropLocation(GeometryUtils.createPoint(77.6245, 12.9352)).dropAddress("Drop 3")
                .itemAmount(new BigDecimal("250.00")).deliveryFee(new BigDecimal("40.00"))
                .build();

        when(orderRepository.findByBuyerId(buyer.getId()))
                .thenReturn(List.of(reviewedCompleted, unreviewedCompleted, createdNotDelivered));
        when(reviewRepository.existsByOrderIdAndReviewerIdAndReviewType(201L, buyer.getId(), ReviewType.PRODUCT))
                .thenReturn(true);
        when(reviewRepository.existsByOrderIdAndReviewerIdAndReviewType(202L, buyer.getId(), ReviewType.PRODUCT))
                .thenReturn(false);

        var eligible = engagementService.getEligibleProductReviewOrders(buyer.getId(), productA1.getId());
        assertEquals(1, eligible.size());
        assertEquals(202L, eligible.get(0).getId());
    }
}
