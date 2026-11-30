package com.gullydrop.controller;

import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.dto.geocoding.GeocodingResponse;
import com.gullydrop.service.GeocodingService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/geocoding")
public class GeocodingController {

    private final GeocodingService geocodingService;

    public GeocodingController(GeocodingService geocodingService) {
        this.geocodingService = geocodingService;
    }

    @GetMapping("/search")
    public ResponseEntity<ApiResponse<GeocodingResponse>> search(
            @RequestParam("q") String query,
            @RequestParam(value = "limit", required = false, defaultValue = "6") Integer limit) {
        GeocodingResponse response = geocodingService.searchAddresses(query, limit);
        return ResponseEntity.ok(ApiResponse.success(response, "Address search completed"));
    }

    @GetMapping("/reverse")
    public ResponseEntity<ApiResponse<GeocodingResponse>> reverse(
            @RequestParam("lat") double latitude,
            @RequestParam("lng") double longitude) {
        GeocodingResponse response = geocodingService.reverseGeocode(latitude, longitude);
        return ResponseEntity.ok(ApiResponse.success(response, "Reverse geocoding completed"));
    }
}
