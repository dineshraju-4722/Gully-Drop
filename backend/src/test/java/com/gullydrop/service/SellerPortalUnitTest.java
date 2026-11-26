package com.gullydrop.service;

import com.gullydrop.dto.product.UpdateProductRequest;
import com.gullydrop.dto.seller.SellerAnalyticsDto;
import com.gullydrop.dto.seller.SellerStoreDto;
import com.gullydrop.dto.seller.SellerStoreRequest;
import com.gullydrop.dto.wallet.WalletDto;
import com.gullydrop.entity.Order;
import com.gullydrop.entity.Product;
import com.gullydrop.entity.SellerStore;
import com.gullydrop.entity.User;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.enums.Role;
import com.gullydrop.exception.UnauthorizedException;
import com.gullydrop.repository.*;
import com.gullydrop.spatial.GeometryUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SellerPortalUnitTest {

    @Mock private SellerStoreRepository sellerStoreRepository;
    @Mock private ProductRepository productRepository;
    @Mock private OrderRepository orderRepository;
    @Mock private UserRepository userRepository;
    @Mock private ReviewRepository reviewRepository;
    @Mock private WalletService walletService;

    private SellerService sellerService;
    private ProductService productService;

    private User seller;
    private User intruder;
    private User buyer;
    private Product p1;
    private Product p2;

    @BeforeEach
    void setUp() {
        sellerService = new SellerService(sellerStoreRepository, productRepository, orderRepository, userRepository, walletService);
        productService = new ProductService(productRepository, userRepository, reviewRepository, orderRepository, sellerStoreRepository);

        seller = User.builder().id(20L).fullName("Corner Roastery").roles("BUYER").build();
        intruder = User.builder().id(99L).fullName("Other User").roles("SELLER").build();
        buyer = User.builder().id(10L).fullName("Rahul Buyer").roles("BUYER").build();

        p1 = Product.builder()
                .id(1L).seller(seller).title("Arabica Roast").category("Coffee")
                .price(new BigDecimal("350.00")).packageTier(PackageTier.BACKPACK)
                .stockQuantity(3).lowStockThreshold(5).isAvailable(true)
                .pickupLocation(GeometryUtils.createPoint(77.6412, 12.9719)).pickupAddress("Indiranagar")
                .build();

        p2 = Product.builder()
                .id(2L).seller(seller).title("Ceramic Mug").category("Homeware")
                .price(new BigDecimal("400.00")).packageTier(PackageTier.TWO_WHEELER_FOOTBOARD)
                .stockQuantity(15).lowStockThreshold(5).isAvailable(true)
                .pickupLocation(GeometryUtils.createPoint(77.6412, 12.9719)).pickupAddress("Indiranagar")
                .build();
    }

    @Test
    void upsertStoreGrantsSellerRoleAndPersistsOperatingHours() {
        when(userRepository.findById(seller.getId())).thenReturn(Optional.of(seller));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(sellerStoreRepository.findBySellerId(seller.getId())).thenReturn(Optional.empty());
        when(sellerStoreRepository.save(any(SellerStore.class))).thenAnswer(inv -> {
            SellerStore s = inv.getArgument(0);
            s.setId(50L);
            return s;
        });

        SellerStoreDto dto = sellerService.upsertStoreProfile(seller.getId(), SellerStoreRequest.builder()
                .storeName("Indiranagar Roasters")
                .tagline("Single-origin neighborhood batches")
                .primaryCategory("Coffee")
                .addressLine("100ft Road, Indiranagar")
                .latitude(12.9719).longitude(77.6412)
                .openingHours("07:30 - 20:30")
                .isOpen(true).onHoliday(false)
                .build());

        assertTrue(seller.hasRole(Role.SELLER));
        assertEquals("Indiranagar Roasters", dto.getStoreName());
        assertEquals("07:30 - 20:30", dto.getOpeningHours());
    }

    @Test
    void ownershipChecksBlockCrossSellerProductMutationsAndArchiveOrderedProducts() {
        when(productRepository.findById(1L)).thenReturn(Optional.of(p1));

        assertThrows(UnauthorizedException.class, () ->
                productService.updateProduct(intruder.getId(), 1L, UpdateProductRequest.builder().title("Hijacked").build()));

        when(orderRepository.existsByProductId(1L)).thenReturn(true);
        String msg = productService.deleteOrArchiveProduct(seller.getId(), 1L);

        assertTrue(msg.contains("archived"));
        assertFalse(p1.getIsAvailable());
        assertEquals(0, p1.getStockQuantity());
        verify(productRepository, never()).delete(any(Product.class));
    }

    @Test
    void analyticsAndCsvExportComputeRealEscrowAndStockMetrics() {
        Order completed = Order.builder()
                .id(101L).buyer(buyer).seller(seller).product(p1).quantity(2)
                .itemAmount(new BigDecimal("700.00")).deliveryFee(new BigDecimal("40.00"))
                .dropAddress("Koramangala").status(OrderStatus.COMPLETED)
                .sellerPrepConfirmed(true).createdAt(Instant.now()).build();

        Order inEscrow = Order.builder()
                .id(102L).buyer(buyer).seller(seller).product(p2).quantity(1)
                .itemAmount(new BigDecimal("400.00")).deliveryFee(new BigDecimal("50.00"))
                .dropAddress("HSR").status(OrderStatus.MATCHED)
                .sellerPrepConfirmed(false).createdAt(Instant.now()).build();

        when(productRepository.findBySellerId(seller.getId())).thenReturn(List.of(p1, p2));
        when(orderRepository.findBySellerId(seller.getId())).thenReturn(List.of(completed, inEscrow));
        when(walletService.getWallet(seller.getId())).thenReturn(
                WalletDto.builder().availableBalance(new BigDecimal("1900.00")).build());

        SellerAnalyticsDto analytics = sellerService.getAnalytics(seller.getId());

        assertEquals(2L, analytics.getTotalProducts());
        assertEquals(1L, analytics.getLowStockCount()); // p1 has stock 3 <= threshold 5
        assertEquals(new BigDecimal("700.00"), analytics.getRealizedRevenue());
        assertEquals(new BigDecimal("400.00"), analytics.getPendingEscrowRevenue());
        assertEquals(new BigDecimal("1900.00"), analytics.getAvailableWalletBalance());
        assertEquals(1, analytics.getTopProducts().size());
        assertEquals(2L, analytics.getTopProducts().get(0).getUnitsSold());

        String csv = sellerService.exportOrdersCsv(seller.getId());
        assertTrue(csv.contains("Order ID,Created At,Product"));
        assertTrue(csv.contains("\"Arabica Roast\",2"));
    }
}
