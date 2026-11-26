package com.gullydrop.controller;

import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.dto.publicapi.ContactInquiryRequest;
import com.gullydrop.dto.publicapi.CoverageZoneDto;
import com.gullydrop.dto.publicapi.DeliveryEstimateRequest;
import com.gullydrop.dto.publicapi.DeliveryEstimateResponse;
import com.gullydrop.service.DeliveryEstimateService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/public")
public class PublicController {

    private static final Logger log = LoggerFactory.getLogger(PublicController.class);
    private final DeliveryEstimateService estimateService;

    public PublicController(DeliveryEstimateService estimateService) {
        this.estimateService = estimateService;
    }

    @PostMapping("/estimate-fee")
    public ResponseEntity<ApiResponse<DeliveryEstimateResponse>> estimateDeliveryFee(
            @Valid @RequestBody DeliveryEstimateRequest request) {
        DeliveryEstimateResponse estimate = estimateService.estimateDeliveryFee(request);
        return ResponseEntity.ok(ApiResponse.success(estimate, "Delivery estimate calculated"));
    }

    @GetMapping("/coverage")
    public ResponseEntity<ApiResponse<List<CoverageZoneDto>>> getCoverageZones() {
        return ResponseEntity.ok(ApiResponse.success(
                estimateService.getDemoCoverageZones(),
                "Illustrative corridor coverage zones retrieved"
        ));
    }

    @PostMapping("/contact")
    public ResponseEntity<ApiResponse<Map<String, String>>> submitContactInquiry(
            @Valid @RequestBody ContactInquiryRequest request) {
        String referenceId = "GD-INQ-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        log.info("Public contact inquiry {} received [topic={}, from={}]", referenceId, request.getTopic(), request.getEmail());
        return ResponseEntity.ok(ApiResponse.success(
                Map.of(
                        "referenceId", referenceId,
                        "receivedAt", Instant.now().toString(),
                        "deliveryStatus", "RECORDED_LOCAL_LOG_EMAIL_DISABLED"
                ),
                "Inquiry recorded under reference " + referenceId + ". Note: automated outbound email notifications require SMTP credentials."
        ));
    }
}
