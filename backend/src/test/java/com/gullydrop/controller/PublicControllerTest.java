package com.gullydrop.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gullydrop.dto.publicapi.ContactInquiryRequest;
import com.gullydrop.dto.publicapi.DeliveryEstimateRequest;
import com.gullydrop.dto.routing.RouteResponse;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.exception.GlobalExceptionHandler;
import com.gullydrop.service.DeliveryEstimateService;
import com.gullydrop.service.OsrmRoutingService;
import com.gullydrop.spatial.GeometryUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.locationtech.jts.geom.Coordinate;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class PublicControllerTest {

    @Mock
    private OsrmRoutingService osrmRoutingService;

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        DeliveryEstimateService estimateService = new DeliveryEstimateService(osrmRoutingService);
        mockMvc = MockMvcBuilders.standaloneSetup(new PublicController(estimateService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    @DisplayName("POST /api/public/estimate-fee calculates transparent tier-based bounty and discloses routing source")
    void testEstimateFeeEndpoint() throws Exception {
        List<Coordinate> coords = List.of(
                new Coordinate(77.5946, 12.9716),
                new Coordinate(77.6245, 12.9352)
        );
        when(osrmRoutingService.calculateRoute(any(), any())).thenReturn(RouteResponse.builder()
                .distanceMeters(6200.0)
                .durationSeconds(1080.0)
                .durationMinutes(18.0)
                .coordinates(coords)
                .routeLineString(GeometryUtils.createLineString(coords))
                .routingSource("OSRM_LIVE")
                .build());

        DeliveryEstimateRequest request = DeliveryEstimateRequest.builder()
                .pickupLatitude(12.9716)
                .pickupLongitude(77.5946)
                .dropLatitude(12.9352)
                .dropLongitude(77.6245)
                .packageTier(PackageTier.TWO_WHEELER_FOOTBOARD)
                .build();

        // 20.00 base + (6.20 * 5.00 = 31.00) + 15.00 footboard = 66.00
        mockMvc.perform(post("/api/public/estimate-fee")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.distanceKm").value(6.2))
                .andExpect(jsonPath("$.data.routingSource").value("OSRM_LIVE"))
                .andExpect(jsonPath("$.data.baseFee").value(20.0))
                .andExpect(jsonPath("$.data.tierSurcharge").value(15.0))
                .andExpect(jsonPath("$.data.suggestedDeliveryBounty").value(66.0));
    }

    @Test
    @DisplayName("GET /api/public/coverage returns demo corridors marked explicitly as demo zones")
    void testCoverageZonesEndpoint() throws Exception {
        mockMvc.perform(get("/api/public/coverage"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].demoZone").value(true));
    }

    @Test
    @DisplayName("POST /api/public/contact validates input and returns inquiry reference")
    void testContactInquiryEndpoint() throws Exception {
        ContactInquiryRequest request = ContactInquiryRequest.builder()
                .name("Aditi Menon")
                .email("aditi@example.com")
                .topic("Merchant Onboarding")
                .message("Interested in onboarding our neighborhood bakery on Indiranagar 12th Main.")
                .build();

        mockMvc.perform(post("/api/public/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.referenceId").exists());
    }
}
