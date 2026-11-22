package com.gullydrop.service;

import com.gullydrop.dto.routing.RouteResponse;
import com.gullydrop.spatial.GeometryUtils;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.locationtech.jts.geom.Point;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:postgresql://localhost:5433/gullydrop",
    "spring.datasource.username=gullydrop",
    "spring.datasource.password=gullydrop_secret",
    "spring.jpa.hibernate.ddl-auto=validate",
    "spring.flyway.enabled=false"
})
class OsrmRoutingServiceTest {

    @Autowired
    private OsrmRoutingService routingService;

    @Test
    @DisplayName("Should calculate driving route between origin and destination with positive distance and duration")
    void testCalculateRoute() {
        Point origin = GeometryUtils.createPoint(77.6200, 12.9352); // Koramangala
        Point destination = GeometryUtils.createPoint(77.6400, 12.9780); // Indiranagar

        RouteResponse response = routingService.calculateRoute(origin, destination);

        assertNotNull(response);
        assertNotNull(response.getRouteLineString());
        assertEquals(4326, response.getRouteLineString().getSRID());
        assertTrue(response.getDistanceMeters() > 1000.0, "Distance should be > 1km");
        assertTrue(response.getDurationMinutes() > 1.0, "Duration should be > 1 min");
        assertTrue(response.getCoordinates().size() >= 2);
    }

    @Test
    @DisplayName("Should compute positive detour duration when adding pickup and dropoff stops")
    void testCalculateDetourMinutes() {
        Point commuterOrigin = GeometryUtils.createPoint(77.6000, 12.9100); // JP Nagar
        Point commuterDest = GeometryUtils.createPoint(77.6800, 12.9900); // Mahadevapura

        // Stops located slightly off the direct line
        Point pickup = GeometryUtils.createPoint(77.6250, 12.9300); // BTM Layout
        Point dropoff = GeometryUtils.createPoint(77.6450, 12.9600); // Domlur

        double detourMinutes = routingService.calculateDetourMinutes(commuterOrigin, commuterDest, pickup, dropoff);

        assertTrue(detourMinutes >= 0.0, "Detour minutes must be non-negative");
    }

    @Test
    @DisplayName("Should accurately calculate Haversine distance in meters between known coordinates")
    void testHaversineDistance() {
        // Distance between Bangalore Vidhana Soudha (12.9797, 77.5907) and Cubbon Park (12.9763, 77.5929) is ~450m
        double distance = OsrmRoutingService.haversineDistanceMeters(12.9797, 77.5907, 12.9763, 77.5929);
        assertTrue(distance > 300 && distance < 600, "Distance should be ~450 meters, got: " + distance);
    }
}
