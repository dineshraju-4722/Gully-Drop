package com.gullydrop.controller;

import com.gullydrop.dto.admin.*;
import com.gullydrop.dto.buyer.SupportTicketDto;
import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.dto.product.ProductDto;
import com.gullydrop.dto.user.UserDto;
import com.gullydrop.dto.wallet.WalletDto;
import com.gullydrop.dto.wallet.WalletLedgerDto;
import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/analytics")
    public ResponseEntity<ApiResponse<AdminAnalyticsDto>> getAnalytics() {
        return ResponseEntity.ok(ApiResponse.success(adminService.getDashboardAnalytics(), "Platform analytics computed"));
    }

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<UserDto>>> listUsers(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) KycStatus kycStatus) {
        return ResponseEntity.ok(ApiResponse.success(adminService.listUsers(q, kycStatus), "Users listed"));
    }

    @PostMapping("/users/{id}/suspend")
    public ResponseEntity<ApiResponse<UserDto>> suspendUser(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody AdminActionNoteRequest req) {
        return ResponseEntity.ok(ApiResponse.success(adminService.suspendUser(principal.getId(), id, req.getReason()), "User suspended"));
    }

    @PostMapping("/users/{id}/reactivate")
    public ResponseEntity<ApiResponse<UserDto>> reactivateUser(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(adminService.reactivateUser(principal.getId(), id), "User reactivated"));
    }

    @PostMapping("/users/{id}/kyc/approve")
    public ResponseEntity<ApiResponse<UserDto>> approveKyc(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(adminService.approveKyc(principal.getId(), id), "KYC verified"));
    }

    @PostMapping("/users/{id}/kyc/reject")
    public ResponseEntity<ApiResponse<UserDto>> rejectKyc(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody AdminActionNoteRequest req) {
        return ResponseEntity.ok(ApiResponse.success(adminService.rejectKyc(principal.getId(), id, req.getReason()), "KYC rejected"));
    }

    @GetMapping("/products")
    public ResponseEntity<ApiResponse<List<ProductDto>>> listProducts(
            @RequestParam(required = false) String moderationStatus) {
        return ResponseEntity.ok(ApiResponse.success(adminService.listProducts(moderationStatus), "Catalog moderation queue retrieved"));
    }

    @PatchMapping("/products/{id}/moderation")
    public ResponseEntity<ApiResponse<ProductDto>> moderateProduct(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody AdminProductModerationRequest req) {
        return ResponseEntity.ok(ApiResponse.success(adminService.moderateProduct(principal.getId(), id, req), "Product moderation updated"));
    }

    @GetMapping("/orders")
    public ResponseEntity<ApiResponse<List<OrderDto>>> listOrders(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(defaultValue = "false") boolean refundRequestedOnly) {
        return ResponseEntity.ok(ApiResponse.success(adminService.listOrders(status, refundRequestedOnly), "Platform orders retrieved"));
    }

    @GetMapping("/wallets")
    public ResponseEntity<ApiResponse<List<WalletDto>>> listWallets() {
        return ResponseEntity.ok(ApiResponse.success(adminService.listWallets(), "Platform wallets retrieved"));
    }

    @GetMapping("/ledger")
    public ResponseEntity<ApiResponse<List<WalletLedgerDto>>> listLedger() {
        return ResponseEntity.ok(ApiResponse.success(adminService.listLedgerEntries(), "Platform wallet ledger retrieved"));
    }

    @GetMapping("/disputes")
    public ResponseEntity<ApiResponse<List<AdminDisputeDto>>> listDisputes() {
        return ResponseEntity.ok(ApiResponse.success(adminService.listDisputes(), "Disputes retrieved"));
    }

    @PostMapping("/disputes/order/{orderId}")
    public ResponseEntity<ApiResponse<AdminDisputeDto>> openDispute(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long orderId,
            @RequestBody Map<String, String> body) {
        String reason = body.getOrDefault("reason", "Manual Review");
        String description = body.getOrDefault("description", "Opened from admin governance queue.");
        return ResponseEntity.ok(ApiResponse.success(
                adminService.createDisputeForOrder(principal.getId(), orderId, reason, description),
                "Dispute opened"));
    }

    @PatchMapping("/disputes/{id}")
    public ResponseEntity<ApiResponse<AdminDisputeDto>> resolveDispute(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody AdminDisputeResolutionRequest req) {
        return ResponseEntity.ok(ApiResponse.success(adminService.resolveDispute(principal.getId(), id, req), "Dispute resolved"));
    }

    @GetMapping("/tickets")
    public ResponseEntity<ApiResponse<List<SupportTicketDto>>> listTickets() {
        return ResponseEntity.ok(ApiResponse.success(adminService.listTickets(), "Support tickets retrieved"));
    }

    @PatchMapping("/tickets/{id}")
    public ResponseEntity<ApiResponse<SupportTicketDto>> updateTicket(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody AdminTicketUpdateRequest req) {
        return ResponseEntity.ok(ApiResponse.success(adminService.updateTicket(principal.getId(), id, req), "Ticket updated"));
    }

    @GetMapping("/settings")
    public ResponseEntity<ApiResponse<List<PlatformSettingDto>>> getSettings() {
        return ResponseEntity.ok(ApiResponse.success(adminService.getSettings(), "Platform configuration retrieved"));
    }

    @PutMapping("/settings/{key}")
    public ResponseEntity<ApiResponse<PlatformSettingDto>> updateSetting(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String key,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(ApiResponse.success(
                adminService.updateSetting(principal.getId(), key, body.getOrDefault("value", "")),
                "Setting updated"));
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<ApiResponse<List<AdminAuditLogDto>>> getAuditLogs() {
        return ResponseEntity.ok(ApiResponse.success(adminService.getAuditLogs(), "Admin audit log retrieved"));
    }

    @GetMapping("/orders/export")
    public ResponseEntity<byte[]> exportOrdersCsv() {
        String csv = adminService.exportOrdersCsv();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"gullydrop-platform-orders.csv\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }
}
