package com.gullydrop.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gullydrop.controller.GeocodingController;
import com.gullydrop.controller.TripController;
import com.gullydrop.dto.geocoding.GeocodingResponse;
import com.gullydrop.dto.routing.RouteResponse;
import com.gullydrop.dto.trip.PublishTripRequest;
import com.gullydrop.dto.trip.TripDto;
import com.gullydrop.dto.trip.TripRoutePreviewRequest;
import com.gullydrop.dto.trip.TripRoutePreviewResponse;
import com.gullydrop.entity.CommuterTrip;
import com.gullydrop.entity.User;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.exception.GlobalExceptionHandler;
import com.gullydrop.repository.CommuterTripRepository;
import com.gullydrop.repository.OrderRepository;
import com.gullydrop.repository.UserRepository;
import com.gullydrop.spatial.GeometryUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.locationtech.jts.geom.Coordinate;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.net.URI;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class CommuterRouteAndGeocodingTest {

    @Mock private RestTemplate restTemplate;
    @Mock private CommuterTripRepository commuterTripRepository;
    @Mock private OrderRepository orderRepository;
    @Mock private UserRepository userRepository;
    @Mock private OsrmRoutingService osrmRoutingService;
    @Mock private UserService userService;

    private ObjectMapper objectMapper;
    private GeocodingService geocodingService;
    private SpatialMatchingService spatialMatchingService;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        objectMapper.findAndRegisterModules();

        geocodingService = new GeocodingService(
                restTemplate,
                objectMapper,
                "NOMINATIM",
                "https://nominatim.openstreetmap.org",
                "GullyDrop-Test/2.0",
                "in",
                0L,
                30L
        );

        spatialMatchingService = new SpatialMatchingService(
                commuterTripRepository,
                orderRepository,
                userRepository,
                osrmRoutingService,
                userService,
                3000.0
        );
    }

    @Test
    void nominatimSearchParsesShortLabelsAndCachesRepeatedQueries() {
        String nominatimJson = """
                [
                  {
                    "lat": "12.978369",
                    "lon": "77.640836",
                    "name": "Indiranagar Metro Station",
                    "display_name": "Indiranagar Metro Station, 100 Feet Road, Indiranagar, Bengaluru, Karnataka, 560038, India",
                    "class": "railway",
                    "type": "station",
                    "address": {
                      "road": "100 Feet Road",
                      "suburb": "Indiranagar",
                      "city": "Bengaluru",
                      "postcode": "560038"
                    }
                  }
                ]
                """;
        when(restTemplate.exchange(
                        argThat((URI uri) -> uri != null
                                && uri.getPath().contains("/search")
                                && uri.getRawQuery().contains("Indiranagar%20Metro")
                                && !uri.getRawQuery().contains("%2520")),
                        eq(HttpMethod.GET),
                        any(HttpEntity.class),
                        eq(String.class)))
                .thenReturn(ResponseEntity.ok(nominatimJson));

        GeocodingResponse first = geocodingService.searchAddresses("Indiranagar Metro", 5);
        assertTrue(first.isAvailable());
        assertFalse(first.isCached());
        assertEquals(1, first.getResults().size());
        assertEquals("Indiranagar Metro Station, Indiranagar, Bengaluru", first.getResults().get(0).getShortLabel());
        assertEquals(12.978369, first.getResults().get(0).getLatitude(), 0.0001);

        GeocodingResponse second = geocodingService.searchAddresses("  indiranagar metro  ", 5);
        assertTrue(second.isCached());
        verify(restTemplate, times(1)).exchange(any(URI.class), eq(HttpMethod.GET), any(HttpEntity.class), eq(String.class));
    }

    @Test
    void geocodingFailureAndReverseGeocodeFallbackDoNotThrowAndExposeFriendlyMessage() {
        when(restTemplate.exchange(
                        argThat((URI uri) -> uri != null && uri.getPath().contains("/reverse")),
                        eq(HttpMethod.GET),
                        any(HttpEntity.class),
                        eq(String.class)))
                .thenThrow(new RestClientException("Nominatim connection timed out"));

        GeocodingResponse rev = geocodingService.reverseGeocode(12.9352, 77.6245);
        assertFalse(rev.isAvailable());
        assertTrue(rev.getResults().isEmpty());
        assertTrue(rev.getErrorMessage().contains("map"));

        assertThrows(BadRequestException.class, () -> geocodingService.reverseGeocode(120.0, 77.0));
        assertThrows(BadRequestException.class, () -> geocodingService.searchAddresses("a", 5));
    }

    @Test
    void previewAndPublishTripValidateSeparationPreserveLonLatOrderingAndStoreMetadata() {
        List<Coordinate> coords = List.of(
                new Coordinate(77.6408, 12.9784),
                new Coordinate(77.6245, 12.9352)
        );
        when(osrmRoutingService.calculateRoute(any(), any())).thenReturn(RouteResponse.builder()
                .distanceMeters(5800.0)
                .durationSeconds(960.0)
                .durationMinutes(16.0)
                .coordinates(coords)
                .routeLineString(GeometryUtils.createLineString(coords))
                .routingSource("OSRM_LIVE")
                .build());

        // Same start and destination (< 100m apart) must be rejected cleanly
        TripRoutePreviewRequest samePin = TripRoutePreviewRequest.builder()
                .originLatitude(12.9784).originLongitude(77.6408)
                .destinationLatitude(12.97841).destinationLongitude(77.64081)
                .build();
        assertThrows(BadRequestException.class, () -> spatialMatchingService.previewRoute(samePin));

        TripRoutePreviewResponse preview = spatialMatchingService.previewRoute(TripRoutePreviewRequest.builder()
                .originLatitude(12.9784).originLongitude(77.6408)
                .destinationLatitude(12.9352).destinationLongitude(77.6245)
                .availableCapacityTier(PackageTier.BACKPACK)
                .build());
        assertTrue(preview.isVerifiedRoute());
        assertEquals(5.8, preview.getDistanceKm());
        assertEquals(3000, preview.getCorridorRadiusMeters());
        // Route coordinates exposed to Leaflet as [lat, lng]
        assertEquals(12.9784, preview.getRouteCoordinates().get(0)[0], 0.0001);
        assertEquals(77.6408, preview.getRouteCoordinates().get(0)[1], 0.0001);

        User commuter = User.builder().id(5L).fullName("Vikram").roles("COMMUTER").build();
        when(userRepository.findById(5L)).thenReturn(Optional.of(commuter));
        when(commuterTripRepository.save(any(CommuterTrip.class))).thenAnswer(inv -> {
            CommuterTrip t = inv.getArgument(0);
            t.setId(99L);
            return t;
        });

        PublishTripRequest pubReq = PublishTripRequest.builder()
                .originLatitude(12.9784).originLongitude(77.6408)
                .destinationLatitude(12.9352).destinationLongitude(77.6245)
                .originAddress("Indiranagar Metro Station, Bengaluru")
                .destinationAddress("Koramangala 4th Block, Bengaluru")
                .requireVerifiedRoute(true)
                .departureTime(Instant.now().plus(20, ChronoUnit.MINUTES))
                .maxDetourMinutes(15)
                .availableCapacityTier(PackageTier.TWO_WHEELER_FOOTBOARD)
                .build();

        TripDto saved = spatialMatchingService.publishTrip(5L, pubReq);
        assertEquals("Indiranagar Metro Station, Bengaluru", saved.getOriginAddress());
        assertEquals("Koramangala 4th Block, Bengaluru", saved.getDestinationAddress());
        assertEquals("OSRM_LIVE", saved.getRoutingSource());

        ArgumentCaptor<CommuterTrip> captor = ArgumentCaptor.forClass(CommuterTrip.class);
        verify(commuterTripRepository).save(captor.capture());
        assertEquals(77.6408, captor.getValue().getOriginPoint().getX(), 0.0001);
        assertEquals(12.9784, captor.getValue().getOriginPoint().getY(), 0.0001);
        assertEquals(4326, captor.getValue().getRoutePath().getSRID());
    }

    @Test
    void publishTripRejectsEstimatedFallbackWhenRequireVerifiedRouteTrue() {
        List<Coordinate> coords = List.of(
                new Coordinate(77.6408, 12.9784),
                new Coordinate(77.6245, 12.9352)
        );
        when(osrmRoutingService.calculateRoute(any(), any())).thenReturn(RouteResponse.builder()
                .distanceMeters(6100.0)
                .durationMinutes(14.6)
                .coordinates(coords)
                .routeLineString(GeometryUtils.createLineString(coords))
                .routingSource("ROAD_FACTOR_ESTIMATE")
                .build());

        User commuter = User.builder().id(5L).fullName("Vikram").roles("COMMUTER").build();
        when(userRepository.findById(5L)).thenReturn(Optional.of(commuter));

        PublishTripRequest req = PublishTripRequest.builder()
                .originLatitude(12.9784).originLongitude(77.6408)
                .destinationLatitude(12.9352).destinationLongitude(77.6245)
                .requireVerifiedRoute(true)
                .departureTime(Instant.now().plus(20, ChronoUnit.MINUTES))
                .availableCapacityTier(PackageTier.BACKPACK)
                .build();

        assertThrows(BadRequestException.class, () -> spatialMatchingService.publishTrip(5L, req));
    }

    @Test
    void controllersExposeStandardizedGeocodingAndPreviewContracts() throws Exception {
        MockMvc geoMvc = MockMvcBuilders.standaloneSetup(new GeocodingController(geocodingService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        when(restTemplate.exchange(
                        argThat((URI uri) -> uri != null && uri.getPath().contains("/search")),
                        eq(HttpMethod.GET),
                        any(HttpEntity.class),
                        eq(String.class)))
                .thenReturn(ResponseEntity.ok("[]"));

        geoMvc.perform(get("/api/geocoding/search").param("q", "Koramangala"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.available").value(true))
                .andExpect(jsonPath("$.data.attribution").value("© OpenStreetMap contributors"));

        MockMvc tripMvc = MockMvcBuilders.standaloneSetup(new TripController(spatialMatchingService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        tripMvc.perform(post("/api/trips/preview")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"originLatitude\":95.0,\"originLongitude\":77.6,\"destinationLatitude\":12.9,\"destinationLongitude\":77.6}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"));
    }
}
