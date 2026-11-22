package com.gullydrop.controller;

import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.dto.delivery.OtpDisplayResponse;
import com.gullydrop.dto.delivery.VerifyOtpRequest;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.DeliveryService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/api/delivery", "/api/deliveries"})
public class DeliveryController {

    private final DeliveryService deliveryService;

    public DeliveryController(DeliveryService deliveryService) {
        this.deliveryService = deliveryService;
    }

    @GetMapping({"/orders/{id}/pickup-otp", "/{id}/pickup-otp"})
    public ResponseEntity<ApiResponse<OtpDisplayResponse>> getPickupOtp(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        OtpDisplayResponse response = deliveryService.getPickupOtp(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.success(response, "Pickup OTP retrieved"));
    }

    @GetMapping({"/orders/{id}/delivery-otp", "/{id}/delivery-otp"})
    public ResponseEntity<ApiResponse<OtpDisplayResponse>> getDeliveryOtp(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        OtpDisplayResponse response = deliveryService.getDeliveryOtp(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.success(response, "Delivery OTP retrieved"));
    }

    @PostMapping({"/orders/{id}/verify-pickup", "/{id}/verify-pickup"})
    public ResponseEntity<ApiResponse<OrderDto>> verifyPickup(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody VerifyOtpRequest request) {
        OrderDto order = deliveryService.verifyPickup(principal.getId(), id, request);
        return ResponseEntity.ok(ApiResponse.success(order, "Pickup verified successfully! Order is now IN_TRANSIT"));
    }

    @PostMapping({"/orders/{id}/verify-delivery", "/{id}/verify-delivery"})
    public ResponseEntity<ApiResponse<OrderDto>> verifyDelivery(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody VerifyOtpRequest request) {
        OrderDto order = deliveryService.verifyDelivery(principal.getId(), id, request);
        return ResponseEntity.ok(ApiResponse.success(order, "Delivery verified and escrow settled successfully!"));
    }
}
