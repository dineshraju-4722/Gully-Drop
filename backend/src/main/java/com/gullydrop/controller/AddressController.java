package com.gullydrop.controller;

import com.gullydrop.dto.buyer.SavedAddressDto;
import com.gullydrop.dto.buyer.SavedAddressRequest;
import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.BuyerEngagementService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/addresses")
public class AddressController {

    private final BuyerEngagementService engagementService;

    public AddressController(BuyerEngagementService engagementService) {
        this.engagementService = engagementService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<SavedAddressDto>>> getAddresses(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(engagementService.getAddresses(principal.getId()), "Saved addresses retrieved"));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<SavedAddressDto>> createAddress(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SavedAddressRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(engagementService.createAddress(principal.getId(), request), "Address saved"));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<SavedAddressDto>> updateAddress(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody SavedAddressRequest request) {
        return ResponseEntity.ok(ApiResponse.success(engagementService.updateAddress(principal.getId(), id, request), "Address updated"));
    }

    @PatchMapping("/{id}/default")
    public ResponseEntity<ApiResponse<SavedAddressDto>> setDefaultAddress(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(engagementService.setDefaultAddress(principal.getId(), id), "Default address updated"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteAddress(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        engagementService.deleteAddress(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.success(null, "Address removed"));
    }
}
