package com.gullydrop.service;

import com.gullydrop.dto.tracking.GpsLocationDto;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:postgresql://localhost:5433/gullydrop",
    "spring.datasource.username=gullydrop",
    "spring.datasource.password=gullydrop_secret",
    "spring.jpa.hibernate.ddl-auto=validate",
    "spring.flyway.enabled=false"
})
class GpsTrackingServiceTest {

    @Autowired
    private GpsTrackingService gpsTrackingService;

    @Test
    @DisplayName("Should cache commuter GPS coordinates in Redis and retrieve latest position")
    void testUpdateAndRetrieveCommuterGps() {
        Long commuterId = 101L;
        Long orderId = 202L;

        GpsLocationDto location = GpsLocationDto.builder()
                .latitude(12.9352)
                .longitude(77.6200)
                .heading(45.5)
                .speed(8.2) // ~30 km/h
                .accuracy(4.0)
                .build();

        GpsLocationDto updated = gpsTrackingService.updateLocation(commuterId, orderId, location);
        assertNotNull(updated);
        assertEquals(commuterId, updated.getCommuterId());
        assertEquals(orderId, updated.getOrderId());
        assertNotNull(updated.getTimestamp());

        // 1. Retrieve commuter location
        Optional<GpsLocationDto> commuterLocationOpt = gpsTrackingService.getCommuterLocation(commuterId);
        assertTrue(commuterLocationOpt.isPresent());
        GpsLocationDto commuterLoc = commuterLocationOpt.get();
        assertEquals(12.9352, commuterLoc.getLatitude(), 0.0001);
        assertEquals(77.6200, commuterLoc.getLongitude(), 0.0001);
        assertEquals(45.5, commuterLoc.getHeading(), 0.1);
        assertEquals(8.2, commuterLoc.getSpeed(), 0.1);

        // 2. Retrieve order location
        Optional<GpsLocationDto> orderLocationOpt = gpsTrackingService.getOrderLocation(orderId);
        assertTrue(orderLocationOpt.isPresent());
        GpsLocationDto orderLoc = orderLocationOpt.get();
        assertEquals(12.9352, orderLoc.getLatitude(), 0.0001);
        assertEquals(77.6200, orderLoc.getLongitude(), 0.0001);
    }
}
