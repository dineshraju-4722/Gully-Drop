package com.gullydrop.controller;

import com.gullydrop.dto.commuter.*;
import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.dto.trip.TripDto;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.CommuterService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/commuter")
public class CommuterController {

    private final CommuterService commuterService;

    public CommuterController(CommuterService commuterService) {
        this.commuterService = commuterService;
    }

    @GetMapping("/analytics")
    public ResponseEntity<ApiResponse<CommuterAnalyticsDto>> getAnalytics(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(
                commuterService.getAnalytics(principal.getId()),
                "Commuter analytics computed"
        ));
    }

    @GetMapping("/vehicles")
    public ResponseEntity<ApiResponse<List<CommuterVehicleDto>>> getVehicles(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(commuterService.getVehicles(principal.getId()), "Vehicles retrieved"));
    }

    @PostMapping("/vehicles")
    public ResponseEntity<ApiResponse<CommuterVehicleDto>> addVehicle(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CommuterVehicleRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(commuterService.addVehicle(principal.getId(), request), "Vehicle registered"));
    }

    @PatchMapping("/vehicles/{id}/primary")
    public ResponseEntity<ApiResponse<CommuterVehicleDto>> setPrimaryVehicle(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(commuterService.setPrimaryVehicle(principal.getId(), id), "Primary vehicle updated"));
    }

    @DeleteMapping("/vehicles/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteVehicle(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        commuterService.deleteVehicle(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.success(null, "Vehicle deleted"));
    }

    @GetMapping("/routes")
    public ResponseEntity<ApiResponse<List<SavedRouteDto>>> getSavedRoutes(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(commuterService.getSavedRoutes(principal.getId()), "Saved routes retrieved"));
    }

    @PostMapping("/routes")
    public ResponseEntity<ApiResponse<SavedRouteDto>> createSavedRoute(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SavedRouteRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(commuterService.createSavedRoute(principal.getId(), request), "Saved commute route stored"));
    }

    @DeleteMapping("/routes/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteSavedRoute(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        commuterService.deleteSavedRoute(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.success(null, "Saved route deleted"));
    }

    @PostMapping("/routes/{id}/publish-trip")
    public ResponseEntity<ApiResponse<TripDto>> launchTripFromRoute(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestParam(required = false) Instant departureTime) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        commuterService.launchTripFromSavedRoute(principal.getId(), id, departureTime),
                        "Commute trip published from saved corridor"));
    }

    @GetMapping("/issues")
    public ResponseEntity<ApiResponse<List<DeliveryIssueDto>>> getMyIssues(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(commuterService.getMyReportedIssues(principal.getId()), "Delivery issues retrieved"));
    }

    @PostMapping("/issues")
    public ResponseEntity<ApiResponse<DeliveryIssueDto>> reportIssue(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody DeliveryIssueRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(commuterService.reportIssue(principal.getId(), request), "Delivery issue logged"));
    }
}
