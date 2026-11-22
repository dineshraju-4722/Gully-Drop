package com.gullydrop.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.gullydrop.dto.tracking.GpsLocationDto;
import com.gullydrop.service.GpsTrackingService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WebSocketTrackingTest {

    @Mock
    private StringRedisTemplate redisTemplate;

    @Mock
    private SimpMessagingTemplate messagingTemplate;

    private ObjectMapper objectMapper;
    private GpsTrackingService gpsTrackingService;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());
        gpsTrackingService = new GpsTrackingService(redisTemplate, objectMapper, messagingTemplate);
    }

    @Test
    @DisplayName("GpsTrackingService broadcasts location update to commuter and order topics")
    void testBroadcastsToTopics() {
        GpsLocationDto location = GpsLocationDto.builder()
                .commuterId(10L)
                .orderId(20L)
                .latitude(12.9716)
                .longitude(77.5946)
                .speed(25.5)
                .heading(90.0)
                .accuracy(5.0)
                .timestamp(Instant.now())
                .build();

        gpsTrackingService.updateLocation(10L, 20L, location);

        ArgumentCaptor<GpsLocationDto> captor = ArgumentCaptor.forClass(GpsLocationDto.class);
        verify(messagingTemplate).convertAndSend(eq("/topic/tracking/commuter/10"), captor.capture());
        verify(messagingTemplate).convertAndSend(eq("/topic/tracking/order/20"), captor.capture());

        assertThat(captor.getAllValues()).hasSize(2);
        assertThat(captor.getAllValues().get(0).getLatitude()).isEqualTo(12.9716);
        assertThat(captor.getAllValues().get(0).getLongitude()).isEqualTo(77.5946);
    }

    @Test
    @DisplayName("GpsWebSocketController processes inbound STOMP message and delegates to service")
    void testWebSocketControllerInboundMessage() {
        GpsTrackingService mockService = mock(GpsTrackingService.class);
        GpsWebSocketController controller = new GpsWebSocketController(mockService);

        GpsLocationDto payload = GpsLocationDto.builder()
                .commuterId(101L)
                .orderId(202L)
                .latitude(13.0827)
                .longitude(80.2707)
                .speed(40.0)
                .heading(180.0)
                .accuracy(4.0)
                .timestamp(Instant.now())
                .build();

        controller.handleGpsUpdate(payload);

        verify(mockService).updateLocation(eq(101L), eq(202L), eq(payload));
    }
}
