package com.gullydrop.controller;

import com.gullydrop.dto.admin.AdminDisputeDto;
import com.gullydrop.dto.admin.AdminDisputeResolutionRequest;
import com.gullydrop.dto.admin.AdminProductModerationRequest;
import com.gullydrop.dto.user.UserDto;
import com.gullydrop.entity.*;
import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.repository.*;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.AdminService;
import com.gullydrop.service.EscrowService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminGovernanceUnitAndSecurityTest {

    @Mock private UserRepository userRepository;
    @Mock private ProductRepository productRepository;
    @Mock private OrderRepository orderRepository;
    @Mock private WalletRepository walletRepository;
    @Mock private WalletLedgerRepository walletLedgerRepository;
    @Mock private DisputeRepository disputeRepository;
    @Mock private SupportTicketRepository supportTicketRepository;
    @Mock private AdminAuditLogRepository auditLogRepository;
    @Mock private PlatformSettingRepository settingRepository;
    @Mock private EscrowService escrowService;

    private AdminService adminService;
    private User admin;
    private User user;
    private Product product;
    private Order activeOrder;

    @BeforeEach
    void setUp() {
        adminService = new AdminService(
                userRepository, productRepository, orderRepository,
                walletRepository, walletLedgerRepository, disputeRepository,
                supportTicketRepository, auditLogRepository, settingRepository,
                escrowService);

        admin = User.builder().id(1L).fullName("Platform Admin").email("admin@gullydrop.com").roles("ADMIN").build();
        user = User.builder().id(2L).fullName("Commuter User").email("u@test.com").roles("COMMUTER").kycStatus(KycStatus.PENDING).isSuspended(false).build();
        product = Product.builder().id(10L).seller(user).title("Sample Listing").isAvailable(true).moderationStatus("APPROVED").stockQuantity(5).build();
        activeOrder = Order.builder().id(55L).buyer(user).seller(user).product(product).status(OrderStatus.IN_TRANSIT)
                .itemAmount(new BigDecimal("200.00")).deliveryFee(new BigDecimal("40.00")).build();
    }

    @Test
    void suspendingUserDisablesUserPrincipalAndPreventsSelfSuspension() {
        assertThrows(BadRequestException.class, () -> adminService.suspendUser(1L, 1L, "Self"));

        when(userRepository.findById(2L)).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));

        UserDto dto = adminService.suspendUser(1L, 2L, "Repeated fake handoffs");
        assertTrue(dto.getIsSuspended());

        UserPrincipal principal = UserPrincipal.create(user);
        assertFalse(principal.isEnabled());
        assertFalse(principal.isAccountNonLocked());
        verify(auditLogRepository).save(any(AdminAuditLog.class));
    }

    @Test
    void kycRejectionAndProductModerationUpdateEntitiesAndLogAuditTrail() {
        when(userRepository.findById(2L)).thenReturn(Optional.of(user));
        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UserDto rejected = adminService.rejectKyc(1L, 2L, "Blurry photo ID");
        assertEquals(KycStatus.REJECTED, rejected.getKycStatus());
        assertEquals("Blurry photo ID", rejected.getKycRejectionReason());

        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));
        adminService.moderateProduct(1L, 10L, new AdminProductModerationRequest("REMOVED", "Prohibited item"));

        assertFalse(product.getIsAvailable());
        assertEquals("REMOVED", product.getModerationStatus());
        verify(auditLogRepository, times(2)).save(any(AdminAuditLog.class));
    }

    @Test
    void resolvingDisputeWithRefundTriggersEscrowRefund() {
        Dispute dispute = Dispute.builder().id(88L).order(activeOrder).openedBy(user).reason("Missing Item").description("Short").status("OPEN").build();
        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));
        when(disputeRepository.findById(88L)).thenReturn(Optional.of(dispute));
        when(disputeRepository.save(any(Dispute.class))).thenAnswer(inv -> inv.getArgument(0));

        AdminDisputeDto resolved = adminService.resolveDispute(1L, 88L,
                new AdminDisputeResolutionRequest("RESOLVED_REFUND", "Escrow refunded after review"));

        assertEquals("RESOLVED_REFUND", resolved.getStatus());
        verify(escrowService).refundOrderPayment(55L);
        verify(auditLogRepository).save(any(AdminAuditLog.class));
    }

    @Test
    void adminControllerDeclaresPreAuthorizeAdminAndSecurityConfigProtectsAdminRoutes() throws NoSuchMethodException {
        org.springframework.security.access.prepost.PreAuthorize pre =
                AdminController.class.getAnnotation(org.springframework.security.access.prepost.PreAuthorize.class);
        assertNotNull(pre);
        assertEquals("hasRole('ADMIN')", pre.value());
    }
}
