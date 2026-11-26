package com.gullydrop.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gullydrop.dto.routing.RouteResponse;
import com.gullydrop.spatial.GeometryUtils;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.LineString;
import org.locationtech.jts.geom.Point;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class OsrmRoutingService {

    private static final Logger log = LoggerFactory.getLogger(OsrmRoutingService.class);
    private static final double AVERAGE_URBAN_SPEED_KMH = 25.0; // Typical city traffic speed

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final String osrmBaseUrl;

    public OsrmRoutingService(
            RestTemplate restTemplate,
            ObjectMapper objectMapper,
            @Value("${gullydrop.routing.osrm-url:http://router.project-osrm.org}") String osrmBaseUrl) {
        this.restTemplate = restTemplate;
        this.objectMapper = objectMapper;
        this.osrmBaseUrl = osrmBaseUrl;
    }

    public RouteResponse calculateRoute(Point origin, Point destination) {
        return calculateRoute(List.of(origin, destination));
    }

    public RouteResponse calculateRoute(List<Point> waypoints) {
        if (waypoints == null || waypoints.size() < 2) {
            throw new IllegalArgumentException("At least two waypoints required to calculate route");
        }

        StringBuilder coordsParam = new StringBuilder();
        for (int i = 0; i < waypoints.size(); i++) {
            Point p = waypoints.get(i);
            coordsParam.append(String.format(Locale.US, "%.6f,%.6f", p.getX(), p.getY()));
            if (i < waypoints.size() - 1) {
                coordsParam.append(";");
            }
        }

        String url = String.format("%s/route/v1/driving/%s?overview=full&geometries=geojson",
                osrmBaseUrl, coordsParam);

        try {
            String jsonStr = restTemplate.getForObject(url, String.class);
            if (jsonStr != null) {
                JsonNode root = objectMapper.readTree(jsonStr);
                if ("Ok".equalsIgnoreCase(root.path("code").asText())) {
                    JsonNode routeNode = root.path("routes").get(0);
                    double distance = routeNode.path("distance").asDouble();
                    double durationSec = routeNode.path("duration").asDouble();

                    JsonNode coordsNode = routeNode.path("geometry").path("coordinates");
                    List<Coordinate> coordinates = new ArrayList<>();
                    if (coordsNode.isArray()) {
                        for (JsonNode coord : coordsNode) {
                            double lon = coord.get(0).asDouble();
                            double lat = coord.get(1).asDouble();
                            coordinates.add(new Coordinate(lon, lat));
                        }
                    }

                    if (coordinates.size() >= 2) {
                        LineString lineString = GeometryUtils.createLineString(coordinates);
                        return RouteResponse.builder()
                                .distanceMeters(distance)
                                .durationSeconds(durationSec)
                                .durationMinutes(durationSec / 60.0)
                                .coordinates(coordinates)
                                .routeLineString(lineString)
                                .routingSource("OSRM_LIVE")
                                .build();
                    }
                }
            }
        } catch (Exception ex) {
            log.warn("OSRM routing service unavailable at {}. Utilizing intelligent fallback: {}", osrmBaseUrl, ex.getMessage());
        }

        // Resilient Fallback: Haversine distance with realistic urban transit duration
        return calculateFallbackRoute(waypoints);
    }

    public double calculateDetourMinutes(Point commuterOrigin, Point commuterDestination, Point pickup, Point dropoff) {
        // Direct route without order
        RouteResponse directRoute = calculateRoute(commuterOrigin, commuterDestination);

        // Detour route: Origin -> Pickup -> Dropoff -> Destination
        RouteResponse detourRoute = calculateRoute(List.of(commuterOrigin, pickup, dropoff, commuterDestination));

        double detourMinutes = detourRoute.getDurationMinutes() - directRoute.getDurationMinutes();
        return Math.max(0.0, detourMinutes);
    }

    private RouteResponse calculateFallbackRoute(List<Point> waypoints) {
        double totalDistance = 0.0;
        List<Coordinate> coordinates = new ArrayList<>();

        for (int i = 0; i < waypoints.size(); i++) {
            Point p = waypoints.get(i);
            coordinates.add(new Coordinate(p.getX(), p.getY()));
            if (i > 0) {
                Point prev = waypoints.get(i - 1);
                totalDistance += haversineDistanceMeters(prev.getY(), prev.getX(), p.getY(), p.getX());
            }
        }

        // Urban routing factor (streets have turns, typical road factor ~1.3x straight-line)
        totalDistance = totalDistance * 1.3;
        double speedMps = (AVERAGE_URBAN_SPEED_KMH * 1000.0) / 3600.0;
        double durationSec = totalDistance / speedMps;

        LineString lineString = GeometryUtils.createLineString(coordinates);
        return RouteResponse.builder()
                .distanceMeters(totalDistance)
                .durationSeconds(durationSec)
                .durationMinutes(durationSec / 60.0)
                .coordinates(coordinates)
                .routeLineString(lineString)
                .routingSource("ROAD_FACTOR_ESTIMATE")
                .build();
    }

    public static double haversineDistanceMeters(double lat1, double lon1, double lat2, double lon2) {
        final double R = 6371000.0; // Earth radius in meters
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) *
                        Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }
}
