package com.gullydrop.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gullydrop.dto.tracking.GpsLocationDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class GpsTrackingService {

    private static final Logger log = LoggerFactory.getLogger(GpsTrackingService.class);
    public static final Duration GPS_TTL = Duration.ofMinutes(10);

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;
    private final SimpMessagingTemplate messagingTemplate;

    // Resilient local fallback cache
    private final Map<String, String> localCache = new ConcurrentHashMap<>();

    public GpsTrackingService(
            @Autowired(required = false) StringRedisTemplate redisTemplate,
            ObjectMapper objectMapper,
            @Autowired(required = false) SimpMessagingTemplate messagingTemplate) {
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
        this.messagingTemplate = messagingTemplate;
    }

    public GpsLocationDto updateLocation(Long commuterId, Long orderId, GpsLocationDto location) {
        location.setCommuterId(commuterId);
        location.setOrderId(orderId);
        location.setTimestamp(Instant.now());

        try {
            String json = objectMapper.writeValueAsString(location);

            // 1. Store commuter latest position in Redis
            setInRedis("gullydrop:gps:commuter:" + commuterId, json);

            // 2. Broadcast to STOMP WebSocket topic for commuter
            if (messagingTemplate != null) {
                messagingTemplate.convertAndSend("/topic/tracking/commuter/" + commuterId, location);
            }

            // 3. If attached to active order, also store order tracking location and broadcast
            if (orderId != null) {
                setInRedis("gullydrop:gps:order:" + orderId, json);
                if (messagingTemplate != null) {
                    messagingTemplate.convertAndSend("/topic/tracking/order/" + orderId, location);
                }
            }
        } catch (Exception ex) {
            log.error("Failed to serialize, store, or broadcast GPS location: {}", ex.getMessage());
        }

        return location;
    }

    public Optional<GpsLocationDto> getCommuterLocation(Long commuterId) {
        return getFromRedis("gullydrop:gps:commuter:" + commuterId);
    }

    public Optional<GpsLocationDto> getOrderLocation(Long orderId) {
        return getFromRedis("gullydrop:gps:order:" + orderId);
    }

    private void setInRedis(String key, String json) {
        if (redisTemplate != null) {
            try {
                redisTemplate.opsForValue().set(key, json, GPS_TTL);
            } catch (Exception ex) {
                log.warn("Redis write failed for {}: {}", key, ex.getMessage());
            }
        }
        localCache.put(key, json);
    }

    private Optional<GpsLocationDto> getFromRedis(String key) {
        String json = null;
        if (redisTemplate != null) {
            try {
                json = redisTemplate.opsForValue().get(key);
            } catch (Exception ex) {
                log.warn("Redis read failed for {}: {}", key, ex.getMessage());
            }
        }

        if (json == null) {
            json = localCache.get(key);
        }

        if (json == null) {
            return Optional.empty();
        }

        try {
            return Optional.of(objectMapper.readValue(json, GpsLocationDto.class));
        } catch (Exception ex) {
            log.error("Failed to deserialize GPS location from JSON: {}", ex.getMessage());
            return Optional.empty();
        }
    }
}
