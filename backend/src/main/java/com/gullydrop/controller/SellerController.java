package com.gullydrop.controller;

import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.dto.seller.SellerAnalyticsDto;
import com.gullydrop.dto.seller.SellerStoreDto;
import com.gullydrop.dto.seller.SellerStoreRequest;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.SellerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/seller")
public class SellerController {

    private final SellerService sellerService;

    public SellerController(SellerService sellerService) {
        this.sellerService = sellerService;
    }

    @GetMapping("/store")
    public ResponseEntity<ApiResponse<SellerStoreDto>> getStoreProfile(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(
                sellerService.getStoreProfile(principal.getId()),
                "Storefront profile retrieved"
        ));
    }

    @PutMapping("/store")
    public ResponseEntity<ApiResponse<SellerStoreDto>> upsertStoreProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SellerStoreRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                sellerService.upsertStoreProfile(principal.getId(), request),
                "Storefront profile saved"
        ));
    }

    @GetMapping("/orders")
    public ResponseEntity<ApiResponse<List<OrderDto>>> getSellerOrders(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) String q) {
        return ResponseEntity.ok(ApiResponse.success(
                sellerService.getSellerOrders(principal.getId(), status, q),
                "Seller orders retrieved"
        ));
    }

    @PostMapping("/orders/{orderId}/ready-for-pickup")
    public ResponseEntity<ApiResponse<OrderDto>> confirmReadyForPickup(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(
                sellerService.confirmOrderReadyForPickup(principal.getId(), orderId),
                "Order marked ready for commuter handoff"
        ));
    }

    @GetMapping("/analytics")
    public ResponseEntity<ApiResponse<SellerAnalyticsDto>> getAnalytics(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(
                sellerService.getAnalytics(principal.getId()),
                "Seller analytics computed"
        ));
    }

    @GetMapping("/orders/export")
    public ResponseEntity<byte[]> exportOrdersCsv(@AuthenticationPrincipal UserPrincipal principal) {
        String csv = sellerService.exportOrdersCsv(principal.getId());
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"gullydrop-seller-orders.csv\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }
}
