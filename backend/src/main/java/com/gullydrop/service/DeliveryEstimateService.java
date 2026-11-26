package com.gullydrop.service;

import com.gullydrop.dto.publicapi.CoverageZoneDto;
import com.gullydrop.dto.publicapi.DeliveryEstimateRequest;
import com.gullydrop.dto.publicapi.DeliveryEstimateResponse;
import com.gullydrop.dto.routing.RouteResponse;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.spatial.GeometryUtils;
import org.locationtech.jts.geom.Point;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class DeliveryEstimateService {

    private static final BigDecimal BASE_FEE = new BigDecimal("20.00");
    private static final BigDecimal PER_KM_RATE = new BigDecimal("5.00");
    private static final BigDecimal MINIMUM_ALLOWED_FEE = new BigDecimal("10.00");

    private final OsrmRoutingService osrmRoutingService;

    public DeliveryEstimateService(OsrmRoutingService osrmRoutingService) {
        this.osrmRoutingService = osrmRoutingService;
    }

    public DeliveryEstimateResponse estimateDeliveryFee(DeliveryEstimateRequest request) {
        Point pickup = GeometryUtils.createPoint(request.getPickupLongitude(), request.getPickupLatitude());
        Point drop = GeometryUtils.createPoint(request.getDropLongitude(), request.getDropLatitude());

        RouteResponse route = osrmRoutingService.calculateRoute(pickup, drop);

        double distanceKm = Math.max(0.2, route.getDistanceMeters() / 1000.0);
        double roundedKm = Math.round(distanceKm * 100.0) / 100.0;
        double roundedMinutes = Math.max(3.0, Math.round(route.getDurationMinutes() * 10.0) / 10.0);

        BigDecimal distanceFee = PER_KM_RATE
                .multiply(BigDecimal.valueOf(roundedKm))
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal tierSurcharge = switch (request.getPackageTier()) {
            case BACKPACK -> BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            case TWO_WHEELER_FOOTBOARD -> new BigDecimal("15.00");
            case CAR_TRUNK -> new BigDecimal("35.00");
        };

        BigDecimal suggestedTotal = BASE_FEE.add(distanceFee).add(tierSurcharge)
                .max(MINIMUM_ALLOWED_FEE)
                .setScale(2, RoundingMode.HALF_UP);

        boolean isLiveOsrm = "OSRM_LIVE".equals(route.getRoutingSource());
        String routingNote = isLiveOsrm
                ? "Calculated using OSRM driving road network geometry."
                : "OSRM service unreachable; calculated using 1.3x urban road-factor distance heuristic (not verified road duration).";

        List<double[]> coords = route.getCoordinates().stream()
                .map(c -> new double[]{c.y, c.x})
                .toList();

        return DeliveryEstimateResponse.builder()
                .distanceKm(roundedKm)
                .estimatedTransitMinutes(roundedMinutes)
                .routingSource(route.getRoutingSource())
                .routingNote(routingNote)
                .packageTier(request.getPackageTier())
                .baseFee(BASE_FEE)
                .distanceFee(distanceFee)
                .tierSurcharge(tierSurcharge)
                .suggestedDeliveryBounty(suggestedTotal)
                .minimumAllowedFee(MINIMUM_ALLOWED_FEE)
                .routeCoordinates(coords)
                .build();
    }

    public List<CoverageZoneDto> getDemoCoverageZones() {
        return List.of(
                CoverageZoneDto.builder()
                        .id("blr-central-east")
                        .city("Bengaluru (Demo Reference)")
                        .corridorName("MG Road — Koramangala Corridor")
                        .neighborhoods("MG Road, Ashok Nagar, Richmond Town, Ejipura, Koramangala")
                        .startLatitude(12.9716)
                        .startLongitude(77.5946)
                        .endLatitude(12.9352)
                        .endLongitude(77.6245)
                        .corridorRadiusMeters(3000)
                        .statusLabel("Illustrative Seed Corridor")
                        .isDemoZone(true)
                        .build(),
                CoverageZoneDto.builder()
                        .id("blr-it-corridor")
                        .city("Bengaluru (Demo Reference)")
                        .corridorName("Indiranagar — Whitefield Corridor")
                        .neighborhoods("Indiranagar 100ft Rd, HAL Old Airport Rd, Marathahalli, ITPL Whitefield")
                        .startLatitude(12.9719)
                        .startLongitude(77.6412)
                        .endLatitude(12.9863)
                        .endLongitude(77.7380)
                        .corridorRadiusMeters(3000)
                        .statusLabel("Illustrative Seed Corridor")
                        .isDemoZone(true)
                        .build(),
                CoverageZoneDto.builder()
                        .id("blr-orr-south")
                        .city("Bengaluru (Demo Reference)")
                        .corridorName("HSR Layout — Electronic City Corridor")
                        .neighborhoods("HSR Layout Sector 1 & 2, Bellandur, Kudlu Gate, Electronic City")
                        .startLatitude(12.9116)
                        .startLongitude(77.6389)
                        .endLatitude(12.8452)
                        .endLongitude(77.6780)
                        .corridorRadiusMeters(3000)
                        .statusLabel("Illustrative Seed Corridor")
                        .isDemoZone(true)
                        .build(),
                CoverageZoneDto.builder()
                        .id("blr-north-central")
                        .city("Bengaluru (Demo Reference)")
                        .corridorName("Malleshwaram — Vidhana Soudha Corridor")
                        .neighborhoods("Malleshwaram 8th Cross, Sankey Rd, Cubbon Park, High Court")
                        .startLatitude(13.0031)
                        .startLongitude(77.5701)
                        .endLatitude(12.9797)
                        .endLongitude(77.5908)
                        .corridorRadiusMeters(3000)
                        .statusLabel("Illustrative Reference Zone")
                        .isDemoZone(true)
                        .build()
        );
    }
}
