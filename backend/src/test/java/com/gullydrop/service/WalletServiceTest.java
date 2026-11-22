package com.gullydrop.service;

import com.gullydrop.dto.wallet.WalletDto;
import com.gullydrop.dto.wallet.WalletLedgerDto;
import com.gullydrop.entity.Order;
import com.gullydrop.entity.Product;
import com.gullydrop.entity.User;
import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.enums.Role;
import com.gullydrop.enums.TransactionType;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.repository.OrderRepository;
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
class WalletServiceTest {

    @Autowired
    private WalletService walletService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    private User createTestUser(String email, Role role) {
        User user = User.builder()
                .fullName("Test " + role.name())
                .email(email)
                .phone("+919000000001")
                .passwordHash("secret")
                .kycStatus(KycStatus.VERIFIED)
                .build();
        user.setRoleSet(Set.of(role));
        return userRepository.save(user);
    }

    private Order createTestOrder(User buyer, User seller, BigDecimal itemAmount, BigDecimal deliveryFee) {
        Product product = Product.builder()
                .seller(seller)
                .title("Test Spice Pack")
                .price(itemAmount)
                .category("Spices")
                .packageTier(PackageTier.BACKPACK)
                .pickupLocation(GeometryUtils.createPoint(77.60, 12.95))
                .pickupAddress("MG Road, Bengaluru")
                .isAvailable(true)
                .build();
        product = productRepository.save(product);

        Order order = Order.builder()
                .buyer(buyer)
                .seller(seller)
                .product(product)
                .dropLocation(GeometryUtils.createPoint(77.65, 12.98))
                .dropAddress("Whitefield, Bengaluru")
                .itemAmount(itemAmount)
                .deliveryFee(deliveryFee)
                .status(OrderStatus.CREATED)
                .build();
        return orderRepository.save(order);
    }

    @Test
    @DisplayName("Should retrieve wallet with initial ₹1,000 balance and record top-up")
    void testWalletInitialAndTopUp() {
        User buyer = createTestUser("buyer.wallet@test.com", Role.BUYER);
        WalletDto initialWallet = walletService.getWallet(buyer.getId());
        assertEquals(0, new BigDecimal("1000.00").compareTo(initialWallet.getAvailableBalance()));
        assertEquals(0, BigDecimal.ZERO.compareTo(initialWallet.getLockedEscrowBalance()));

        // Perform Top-Up
        WalletDto updatedWallet = walletService.topUp(buyer.getId(), new BigDecimal("500.00"));
        assertEquals(0, new BigDecimal("1500.00").compareTo(updatedWallet.getAvailableBalance()));

        // Verify Ledger has 2 entries (initial + topup)
        List<WalletLedgerDto> history = walletService.getLedgerHistory(buyer.getId());
        assertEquals(2, history.size());
        assertEquals(TransactionType.TOP_UP, history.get(0).getTransactionType());
        assertEquals(0, new BigDecimal("500.00").compareTo(history.get(0).getAmount()));
    }

    @Test
    @DisplayName("Should lock funds into escrow and prevent locking when funds are insufficient")
    void testEscrowLocking() {
        User buyer = createTestUser("buyer.escrow@test.com", Role.BUYER);
        User seller = createTestUser("seller.escrow@test.com", Role.SELLER);
        Order order = createTestOrder(buyer, seller, new BigDecimal("300.00"), new BigDecimal("50.00"));

        // Lock ₹350 into escrow (item + delivery fee)
        walletService.lockEscrow(buyer.getId(), order, new BigDecimal("350.00"));

        WalletDto buyerWallet = walletService.getWallet(buyer.getId());
        assertEquals(0, new BigDecimal("650.00").compareTo(buyerWallet.getAvailableBalance()));
        assertEquals(0, new BigDecimal("350.00").compareTo(buyerWallet.getLockedEscrowBalance()));

        // Attempting to lock ₹700 when only ₹650 available must throw BadRequestException
        assertThrows(BadRequestException.class, () ->
                walletService.lockEscrow(buyer.getId(), order, new BigDecimal("700.00")));
    }

    @Test
    @DisplayName("Should release escrow upon delivery to seller and commuter, updating balances and ledger")
    void testEscrowReleaseSettlement() {
        User buyer = createTestUser("settle.buyer@test.com", Role.BUYER);
        User seller = createTestUser("settle.seller@test.com", Role.SELLER);
        User commuter = createTestUser("settle.commuter@test.com", Role.COMMUTER);

        BigDecimal itemAmount = new BigDecimal("400.00");
        BigDecimal deliveryFee = new BigDecimal("60.00");
        BigDecimal total = itemAmount.add(deliveryFee);

        Order order = createTestOrder(buyer, seller, itemAmount, deliveryFee);
        order.setCommuter(commuter);
        order = orderRepository.save(order);

        // 1. Lock escrow
        walletService.lockEscrow(buyer.getId(), order, total);

        // 2. Release escrow
        walletService.releaseEscrow(buyer.getId(), seller.getId(), commuter.getId(), order, itemAmount, deliveryFee);

        // Check Buyer
        WalletDto buyerWallet = walletService.getWallet(buyer.getId());
        assertEquals(0, BigDecimal.ZERO.compareTo(buyerWallet.getLockedEscrowBalance()));

        // Check Seller (starts with 1000 + 400 = 1400)
        WalletDto sellerWallet = walletService.getWallet(seller.getId());
        assertEquals(0, new BigDecimal("1400.00").compareTo(sellerWallet.getAvailableBalance()));

        // Check Commuter (starts with 1000 + 60 = 1060)
        WalletDto commuterWallet = walletService.getWallet(commuter.getId());
        assertEquals(0, new BigDecimal("1060.00").compareTo(commuterWallet.getAvailableBalance()));
    }

    @Test
    @DisplayName("Should refund escrow back to buyer available balance on cancellation")
    void testEscrowRefund() {
        User buyer = createTestUser("refund.buyer@test.com", Role.BUYER);
        User seller = createTestUser("refund.seller@test.com", Role.SELLER);
        Order order = createTestOrder(buyer, seller, new BigDecimal("250.00"), new BigDecimal("40.00"));

        walletService.lockEscrow(buyer.getId(), order, new BigDecimal("290.00"));

        // Refund full escrow
        walletService.refundEscrow(buyer.getId(), order, new BigDecimal("290.00"));

        WalletDto buyerWallet = walletService.getWallet(buyer.getId());
        assertEquals(0, new BigDecimal("1000.00").compareTo(buyerWallet.getAvailableBalance()));
        assertEquals(0, BigDecimal.ZERO.compareTo(buyerWallet.getLockedEscrowBalance()));
    }
}
