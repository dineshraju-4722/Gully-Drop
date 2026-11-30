package com.gullydrop.dto.trip;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TripRoutePreviewResponse {
    private Double distanceKm;
    private Double estimatedDurationMinutes;
    private String routingSource;
    private boolean verifiedRoute;
    private String routingNote;
    private Integer corridorRadiusMeters;
    private List<double[]> routeCoordinates;
}
