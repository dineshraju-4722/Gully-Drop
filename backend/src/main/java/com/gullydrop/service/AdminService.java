package com.gullydrop.service;

import com.gullydrop.dto.admin.*;
import com.gullydrop.dto.buyer.SupportTicketDto;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.dto.product.ProductDto;
import com.gullydrop.dto.user.UserDto;
import com.gullydrop.dto.wallet.WalletDto;
import com.gullydrop.dto.wallet.WalletLedgerDto;
import com.gullydrop.entity.*;
import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.enums.TicketStatus;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.exception.ResourceNotFoundException;
import com.gullydrop.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final WalletRepository walletRepository;
    private final WalletLedgerRepository walletLedgerRepository;
    private final DisputeRepository disputeRepository;
    private final SupportTicketRepository supportTicketRepository;
    private final AdminAuditLogRepository auditLogRepository;
    private final PlatformSettingRepository settingRepository;
    private final EscrowService escrowService;
    private NotificationService notificationService;

    @Autowired(required = false)
    public void setNotificationService(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    public AdminService(UserRepository userRepository,
                        ProductRepository productRepository,
                        OrderRepository orderRepository,
                        WalletRepository walletRepository,
                        WalletLedgerRepository walletLedgerRepository,
                        DisputeRepository disputeRepository,
                        SupportTicketRepository supportTicketRepository,
                        AdminAuditLogRepository auditLogRepository,
                        PlatformSettingRepository settingRepository,
                        EscrowService escrowService) {
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.walletRepository = walletRepository;
        this.walletLedgerRepository = walletLedgerRepository;
        this.disputeRepository = disputeRepository;
        this.supportTicketRepository = supportTicketRepository;
        this.auditLogRepository = auditLogRepository;
        this.settingRepository = settingRepository;
        this.escrowService = escrowService;
    }

    @Transactional(readOnly = true)
    public AdminAnalyticsDto getDashboardAnalytics() {
        List<User> users = userRepository.findAll();
        List<Product> products = productRepository.findAll();
        List<Order> orders = orderRepository.findAll();
        List<Wallet> wallets = walletRepository.findAll();
        List<Dispute> disputes = disputeRepository.findAll();
        List<SupportTicket> tickets = supportTicketRepository.findAll();

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (OrderStatus st : OrderStatus.values()) {
            byStatus.put(st.name(), 0L);
        }

        long active = 0;
        long completed = 0;
        long cancelled = 0;
        BigDecimal settledVolume = BigDecimal.ZERO;

        for (Order o : orders) {
            byStatus.merge(o.getStatus().name(), 1L, Long::sum);
            if (o.getStatus() == OrderStatus.COMPLETED || o.getStatus() == OrderStatus.DELIVERED) {
                completed++;
                settledVolume = settledVolume.add(o.getItemAmount().add(o.getDeliveryFee()));
            } else if (o.getStatus() == OrderStatus.CANCELLED) {
                cancelled++;
            } else {
                active++;
            }
        }

        BigDecimal totalAvailable = wallets.stream()
                .map(Wallet::getAvailableBalance)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal totalEscrow = wallets.stream()
                .map(Wallet::getLockedEscrowBalance)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        return AdminAnalyticsDto.builder()
                .totalUsers(users.size())
                .suspendedUsers(users.stream().filter(u -> Boolean.TRUE.equals(u.getIsSuspended())).count())
                .pendingKycCount(users.stream().filter(u -> u.getKycStatus() == KycStatus.PENDING).count())
                .totalProducts(products.size())
                .flaggedProducts(products.stream().filter(p -> !"APPROVED".equals(p.getModerationStatus())).count())
                .totalOrders(orders.size())
                .activeOrders(active)
                .completedOrders(completed)
                .cancelledOrders(cancelled)
                .totalAvailableBalances(totalAvailable)
                .totalLockedEscrow(totalEscrow)
                .totalSettledOrderVolume(settledVolume.setScale(2, RoundingMode.HALF_UP))
                .openDisputesCount(disputes.stream().filter(d -> "OPEN".equals(d.getStatus()) || "UNDER_REVIEW".equals(d.getStatus())).count())
                .openTicketsCount(tickets.stream().filter(t -> t.getStatus() == TicketStatus.OPEN || t.getStatus() == TicketStatus.IN_REVIEW).count())
                .ordersByStatus(byStatus)
                .recentAuditLogs(auditLogRepository.findTop100ByOrderByCreatedAtDesc().stream()
                        .limit(10)
                        .map(AdminAuditLogDto::fromEntity)
                        .toList())
                .build();
    }

    // --- User & KYC Governance ---

    @Transactional(readOnly = true)
    public List<UserDto> listUsers(String q, KycStatus kycStatus) {
        String search = q != null ? q.trim().toLowerCase() : "";
        return userRepository.findAll().stream()
                .filter(u -> kycStatus == null || u.getKycStatus() == kycStatus)
                .filter(u -> search.isEmpty()
                        || u.getFullName().toLowerCase().contains(search)
                        || u.getEmail().toLowerCase().contains(search))
                .sorted(Comparator.comparing(User::getId))
                .map(UserDto::fromEntity)
                .toList();
    }

    @Transactional
    public UserDto suspendUser(Long adminId, Long targetUserId, String reason) {
        if (adminId.equals(targetUserId)) {
            throw new BadRequestException("Administrators cannot suspend their own active account.");
        }
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + targetUserId));
        target.setIsSuspended(true);
        target.setSuspensionReason(reason.trim());
        target = userRepository.save(target);

        recordAudit(adminId, "USER_SUSPENDED", "USER", targetUserId,
                "Suspended " + target.getEmail() + ": " + reason.trim());
        return UserDto.fromEntity(target);
    }

    @Transactional
    public UserDto reactivateUser(Long adminId, Long targetUserId) {
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + targetUserId));
        target.setIsSuspended(false);
        target.setSuspensionReason(null);
        target = userRepository.save(target);

        recordAudit(adminId, "USER_REACTIVATED", "USER", targetUserId,
                "Reactivated account " + target.getEmail());
        return UserDto.fromEntity(target);
    }

    @Transactional
    public UserDto approveKyc(Long adminId, Long targetUserId) {
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + targetUserId));
        target.setKycStatus(KycStatus.VERIFIED);
        target.setKycRejectionReason(null);
        target.setTrustScore(Math.max(target.getTrustScore() != null ? target.getTrustScore() : 50, 70));
        target = userRepository.save(target);

        recordAudit(adminId, "KYC_APPROVED", "USER", targetUserId,
                "Approved KYC verification for " + target.getEmail());
        if (notificationService != null) {
            notificationService.dispatchSafely(
                    targetUserId,
                    "SYSTEM_ALERT",
                    "KYC verification approved",
                    "Your identity documents were approved. Higher trust and commuter matching limits unlocked.",
                    "/profile"
            );
        }
        return UserDto.fromEntity(target);
    }

    @Transactional
    public UserDto rejectKyc(Long adminId, Long targetUserId, String reason) {
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + targetUserId));
        target.setKycStatus(KycStatus.REJECTED);
        target.setKycRejectionReason(reason.trim());
        target = userRepository.save(target);

        recordAudit(adminId, "KYC_REJECTED", "USER", targetUserId,
                "Rejected KYC for " + target.getEmail() + ": " + reason.trim());
        if (notificationService != null) {
            notificationService.dispatchSafely(
                    targetUserId,
                    "SYSTEM_ALERT",
                    "KYC verification rejected",
                    "Reason: " + reason.trim(),
                    "/profile"
            );
        }
        return UserDto.fromEntity(target);
    }

    // --- Catalog Moderation ---

    @Transactional(readOnly = true)
    public List<ProductDto> listProducts(String moderationStatus) {
        return productRepository.findAll().stream()
                .filter(p -> moderationStatus == null || moderationStatus.isBlank()
                        || moderationStatus.equalsIgnoreCase(p.getModerationStatus()))
                .sorted(Comparator.comparing(Product::getId).reversed())
                .map(ProductDto::fromEntity)
                .toList();
    }

    @Transactional
    public ProductDto moderateProduct(Long adminId, Long productId, AdminProductModerationRequest req) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + productId));
        product.setModerationStatus(req.getModerationStatus());
        product.setModerationNote(req.getModerationNote());
        if ("REMOVED".equals(req.getModerationStatus()) || "FLAGGED".equals(req.getModerationStatus())) {
            product.setIsAvailable(false);
        } else if ("APPROVED".equals(req.getModerationStatus()) && (product.getStockQuantity() == null || product.getStockQuantity() > 0)) {
            product.setIsAvailable(true);
        }
        product = productRepository.save(product);

        recordAudit(adminId, "PRODUCT_MODERATED", "PRODUCT", productId,
                "Set status " + req.getModerationStatus() + " on \"" + product.getTitle() + "\"");
        return ProductDto.fromEntity(product);
    }

    // --- Orders & Financial Ledger ---

    @Transactional(readOnly = true)
    public List<OrderDto> listOrders(OrderStatus status, boolean refundRequestedOnly) {
        return orderRepository.findAll().stream()
                .filter(o -> status == null || o.getStatus() == status)
                .filter(o -> !refundRequestedOnly || Boolean.TRUE.equals(o.getRefundRequested()))
                .sorted(Comparator.comparing(Order::getId).reversed())
                .map(OrderDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<WalletDto> listWallets() {
        return walletRepository.findAll().stream()
                .sorted(Comparator.comparing(Wallet::getId))
                .map(WalletDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<WalletLedgerDto> listLedgerEntries() {
        return walletLedgerRepository.findAll().stream()
                .sorted(Comparator.comparing(WalletLedger::getCreatedAt).reversed())
                .limit(200)
                .map(WalletLedgerDto::fromEntity)
                .toList();
    }

    // --- Disputes & Tickets ---

    @Transactional(readOnly = true)
    public List<AdminDisputeDto> listDisputes() {
        return disputeRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(AdminDisputeDto::fromEntity)
                .toList();
    }

    @Transactional
    public AdminDisputeDto createDisputeForOrder(Long adminId, Long orderId, String reason, String description) {
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin not found: " + adminId));
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        Dispute dispute = disputeRepository.save(Dispute.builder()
                .order(order)
                .openedBy(admin)
                .reason(reason.trim())
                .description(description.trim())
                .status("OPEN")
                .build());
        recordAudit(adminId, "DISPUTE_OPENED", "ORDER", orderId, "Opened dispute: " + reason);
        return AdminDisputeDto.fromEntity(dispute);
    }

    @Transactional
    public AdminDisputeDto resolveDispute(Long adminId, Long disputeId, AdminDisputeResolutionRequest req) {
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin not found: " + adminId));
        Dispute dispute = disputeRepository.findById(disputeId)
                .orElseThrow(() -> new ResourceNotFoundException("Dispute not found: " + disputeId));

        if ("RESOLVED_REFUND".equals(req.getStatus())) {
            Order order = dispute.getOrder();
            if (order.getStatus() != OrderStatus.CANCELLED && order.getStatus() != OrderStatus.COMPLETED) {
                escrowService.refundOrderPayment(order.getId());
            }
        }

        dispute.setStatus(req.getStatus());
        dispute.setResolutionNote(req.getResolutionNote().trim());
        dispute.setResolvedBy(admin);
        dispute = disputeRepository.save(dispute);

        recordAudit(adminId, "DISPUTE_RESOLVED", "DISPUTE", disputeId,
                "Resolved dispute #" + disputeId + " as " + req.getStatus() + ": " + req.getResolutionNote());
        if (notificationService != null) {
            Order ord = dispute.getOrder();
            notificationService.dispatchSafely(
                    ord.getBuyer().getId(),
                    "ESCROW_EVENT",
                    "Dispute #" + disputeId + " resolved (" + req.getStatus() + ")",
                    req.getResolutionNote().trim(),
                    "/orders/" + ord.getId()
            );
            notificationService.dispatchSafely(
                    ord.getSeller().getId(),
                    "ESCROW_EVENT",
                    "Dispute #" + disputeId + " resolved (" + req.getStatus() + ")",
                    req.getResolutionNote().trim(),
                    "/seller"
            );
        }
        return AdminDisputeDto.fromEntity(dispute);
    }

    @Transactional(readOnly = true)
    public List<SupportTicketDto> listTickets() {
        return supportTicketRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(SupportTicketDto::fromEntity)
                .toList();
    }

    @Transactional
    public SupportTicketDto updateTicket(Long adminId, Long ticketId, AdminTicketUpdateRequest req) {
        SupportTicket ticket = supportTicketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + ticketId));
        ticket.setStatus(req.getStatus());
        ticket.setResolutionNote(req.getResolutionNote());
        ticket = supportTicketRepository.save(ticket);

        recordAudit(adminId, "TICKET_UPDATED", "TICKET", ticketId,
                "Updated support ticket #" + ticketId + " -> " + req.getStatus());
        if (notificationService != null && ticket.getUser() != null) {
            notificationService.dispatchSafely(
                    ticket.getUser().getId(),
                    "SYSTEM_ALERT",
                    "Support ticket #" + ticketId + " -> " + req.getStatus(),
                    req.getResolutionNote() != null && !req.getResolutionNote().isBlank()
                            ? req.getResolutionNote().trim()
                            : "Platform team updated your support ticket.",
                    "/orders/history"
            );
        }
        return SupportTicketDto.fromEntity(ticket);
    }

    // --- Settings, Audit Logs & Export ---

    @Transactional(readOnly = true)
    public List<PlatformSettingDto> getSettings() {
        return settingRepository.findAll().stream()
                .sorted(Comparator.comparing(PlatformSetting::getSettingKey))
                .map(PlatformSettingDto::fromEntity)
                .toList();
    }

    @Transactional
    public PlatformSettingDto updateSetting(Long adminId, String key, String value) {
        PlatformSetting setting = settingRepository.findById(key)
                .orElseThrow(() -> new ResourceNotFoundException("Setting key not found: " + key));
        String oldVal = setting.getSettingValue();
        setting.setSettingValue(value.trim());
        setting = settingRepository.save(setting);

        recordAudit(adminId, "SETTING_UPDATED", "SETTING", null,
                String.format("Updated %s: %s -> %s", key, oldVal, value.trim()));
        return PlatformSettingDto.fromEntity(setting);
    }

    @Transactional(readOnly = true)
    public List<AdminAuditLogDto> getAuditLogs() {
        return auditLogRepository.findTop100ByOrderByCreatedAtDesc().stream()
                .map(AdminAuditLogDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public String exportOrdersCsv() {
        StringBuilder sb = new StringBuilder();
        sb.append("Order ID,Group ID,Buyer,Seller,Commuter,Product,Qty,Item Amount,Delivery Fee,Status,Refund Requested,Created At\n");
        for (OrderDto o : listOrders(null, false)) {
            sb.append(o.getId()).append(',')
              .append(csv(o.getOrderGroupId())).append(',')
              .append(csv(o.getBuyerName())).append(',')
              .append(csv(o.getSellerName())).append(',')
              .append(csv(o.getCommuterName())).append(',')
              .append(csv(o.getProductTitle())).append(',')
              .append(o.getQuantity() != null ? o.getQuantity() : 1).append(',')
              .append(o.getItemAmount()).append(',')
              .append(o.getDeliveryFee()).append(',')
              .append(o.getStatus()).append(',')
              .append(Boolean.TRUE.equals(o.getRefundRequested())).append(',')
              .append(csv(o.getCreatedAt() != null ? o.getCreatedAt().toString() : ""))
              .append('\n');
        }
        return sb.toString();
    }

    private void recordAudit(Long adminId, String actionType, String targetEntity, Long targetId, String details) {
        User admin = userRepository.findById(adminId).orElse(null);
        if (admin == null) return;
        auditLogRepository.save(AdminAuditLog.builder()
                .admin(admin)
                .actionType(actionType)
                .targetEntity(targetEntity)
                .targetId(targetId)
                .details(details)
                .build());
    }

    private String csv(String s) {
        if (s == null) return "\"\"";
        return "\"" + s.replace("\"", "\"\"") + "\"";
    }
}
