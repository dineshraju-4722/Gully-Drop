package com.gullydrop.controller;

import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.dto.matching.MatchedOrderDto;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.dto.trip.PublishTripRequest;
import com.gullydrop.dto.trip.TripDto;
import com.gullydrop.dto.trip.TripRoutePreviewRequest;
import com.gullydrop.dto.trip.TripRoutePreviewResponse;
import com.gullydrop.enums.TripStatus;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.SpatialMatchingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/trips")
public class TripController {

    private final SpatialMatchingService spatialMatchingService;

    public TripController(SpatialMatchingService spatialMatchingService) {
        this.spatialMatchingService = spatialMatchingService;
    }

    @PostMapping("/preview")
    public ResponseEntity<ApiResponse<TripRoutePreviewResponse>> previewTripRoute(
            @Valid @RequestBody TripRoutePreviewRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                spatialMatchingService.previewRoute(request),
                "Commute route preview calculated"));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<TripDto>> publishTrip(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody PublishTripRequest request) {
        TripDto trip = spatialMatchingService.publishTrip(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(trip, "Commuter trip published successfully with OSRM route"));
    }

    @GetMapping({"/my", "/active"})
    public ResponseEntity<ApiResponse<List<TripDto>>> getMyTrips(@AuthenticationPrincipal UserPrincipal principal) {
        List<TripDto> trips = spatialMatchingService.getCommuterTrips(principal.getId());
        return ResponseEntity.ok(ApiResponse.success(trips, "Commuter trips retrieved"));
    }

    @GetMapping({"/{id}/matched-orders", "/{id}/matches"})
    public ResponseEntity<ApiResponse<List<MatchedOrderDto>>> getMatchedOrders(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        List<MatchedOrderDto> matched = spatialMatchingService.findMatchedOrdersForTrip(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.success(matched, "Corridor matched orders retrieved"));
    }

    @PostMapping("/{tripId}/accept-order/{orderId}")
    public ResponseEntity<ApiResponse<OrderDto>> acceptOrder(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long tripId,
            @PathVariable Long orderId) {
        OrderDto accepted = spatialMatchingService.assignOrderToTrip(principal.getId(), tripId, orderId);
        return ResponseEntity.ok(ApiResponse.success(accepted, "Order accepted and matched to commuter trip successfully"));
    }

    @PatchMapping("/{tripId}/status")
    public ResponseEntity<ApiResponse<TripDto>> updateTripStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long tripId,
            @RequestParam TripStatus status) {
        return ResponseEntity.ok(ApiResponse.success(
                spatialMatchingService.updateTripStatus(principal.getId(), tripId, status),
                "Commute trip status updated"));
    }
}
