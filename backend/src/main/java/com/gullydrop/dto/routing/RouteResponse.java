package com.gullydrop.dto.routing;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.LineString;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RouteResponse {
    private Double distanceMeters;
    private Double durationSeconds;
    private Double durationMinutes;
    private List<Coordinate> coordinates;
    private LineString routeLineString;
    @Builder.Default
    private String routingSource = "OSRM_LIVE";
}
