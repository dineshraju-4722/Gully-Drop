package com.gullydrop.controller;

import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.dto.tracking.GpsLocationDto;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.GpsTrackingService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tracking")
public class TrackingController {

    private final GpsTrackingService gpsTrackingService;

    public TrackingController(GpsTrackingService gpsTrackingService) {
        this.gpsTrackingService = gpsTrackingService;
    }

    @PostMapping({"/update", "/gps"})
    public ResponseEntity<ApiResponse<GpsLocationDto>> updateLocation(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) Long orderId,
            @Valid @RequestBody GpsLocationDto location) {
        Long effectiveOrderId = (orderId != null) ? orderId : location.getOrderId();
        Long effectiveCommuterId = (location.getCommuterId() != null)
                ? location.getCommuterId()
                : (principal != null ? principal.getId() : 1L);

        GpsLocationDto updated = gpsTrackingService.updateLocation(effectiveCommuterId, effectiveOrderId, location);
        return ResponseEntity.ok(ApiResponse.success(updated, "GPS location updated successfully"));
    }

    @GetMapping({"/order/{orderId}", "/{orderId}", "/gps/{orderId}"})
    public ResponseEntity<ApiResponse<GpsLocationDto>> getOrderLocation(@PathVariable Long orderId) {
        return gpsTrackingService.getOrderLocation(orderId)
                .map(loc -> ResponseEntity.ok(ApiResponse.success(loc, "Order tracking location retrieved")))
                .orElseGet(() -> ResponseEntity.ok(ApiResponse.error("No active tracking location found for order #" + orderId)));
    }

    @GetMapping("/commuter/{commuterId}")
    public ResponseEntity<ApiResponse<GpsLocationDto>> getCommuterLocation(@PathVariable Long commuterId) {
        return gpsTrackingService.getCommuterLocation(commuterId)
                .map(loc -> ResponseEntity.ok(ApiResponse.success(loc, "Commuter location retrieved")))
                .orElseGet(() -> ResponseEntity.ok(ApiResponse.error("No active location found for commuter #" + commuterId)));
    }
}
