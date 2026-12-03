package com.gullydrop.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gullydrop.dto.geocoding.GeocodingResponse;
import com.gullydrop.dto.geocoding.GeocodingResultDto;
import com.gullydrop.exception.BadRequestException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class GeocodingService {

    private static final Logger log = LoggerFactory.getLogger(GeocodingService.class);
    private static final String OSM_ATTRIBUTION = "© OpenStreetMap contributors";
    private static final int MAX_CACHE_ENTRIES = 500;

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final String provider;
    private final String nominatimBaseUrl;
    private final String userAgent;
    private final String countryCodes;
    private final long minIntervalMs;
    private final long cacheTtlSeconds;

    private final Map<String, CacheEntry> cache = Collections.synchronizedMap(
            new LinkedHashMap<>(64, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, CacheEntry> eldest) {
                    return size() > MAX_CACHE_ENTRIES;
                }
            });

    private long lastExternalCallMs = 0L;
    private final Object rateLimitLock = new Object();

    public GeocodingService(
            RestTemplate restTemplate,
            ObjectMapper objectMapper,
            @Value("${gullydrop.geocoding.provider:NOMINATIM}") String provider,
            @Value("${gullydrop.geocoding.nominatim-url:https://nominatim.openstreetmap.org}") String nominatimBaseUrl,
            @Value("${gullydrop.geocoding.user-agent:GullyDrop/2.0 (hyperlocal-delivery-app)}") String userAgent,
            @Value("${gullydrop.geocoding.country-codes:in}") String countryCodes,
            @Value("${gullydrop.geocoding.min-interval-ms:1100}") long minIntervalMs,
            @Value("${gullydrop.geocoding.cache-ttl-minutes:30}") long cacheTtlMinutes) {
        this.restTemplate = restTemplate;
        this.objectMapper = objectMapper;
        this.provider = provider != null ? provider.trim().toUpperCase(Locale.ROOT) : "NOMINATIM";
        this.nominatimBaseUrl = nominatimBaseUrl;
        this.userAgent = userAgent;
        this.countryCodes = countryCodes;
        this.minIntervalMs = Math.max(0L, minIntervalMs);
        this.cacheTtlSeconds = Math.max(60L, cacheTtlMinutes * 60L);
    }

    public GeocodingResponse searchAddresses(String rawQuery, Integer requestedLimit) {
        if (rawQuery == null || rawQuery.trim().length() < 2) {
            throw new BadRequestException("Please enter at least 2 characters to search for an address.");
        }

        String normalizedQuery = rawQuery.trim();
        int limit = requestedLimit == null ? 6 : Math.max(1, Math.min(8, requestedLimit));

        if ("NONE".equals(provider) || "DISABLED".equals(provider)) {
            return unavailableResponse(
                    "Address search is disabled in this environment. Pin a location directly on the map.");
        }

        String cacheKey = "search:" + normalizedQuery.toLowerCase(Locale.ROOT) + ":" + limit;
        GeocodingResponse cached = getFromCache(cacheKey);
        if (cached != null) {
            return GeocodingResponse.builder()
                    .provider(cached.getProvider())
                    .attribution(cached.getAttribution())
                    .available(cached.isAvailable())
                    .cached(true)
                    .errorMessage(cached.getErrorMessage())
                    .results(cached.getResults())
                    .build();
        }

        UriComponentsBuilder uriBuilder = UriComponentsBuilder.fromUriString(nominatimBaseUrl + "/search")
                .queryParam("q", normalizedQuery)
                .queryParam("format", "jsonv2")
                .queryParam("addressdetails", "1")
                .queryParam("limit", limit);
        if (countryCodes != null && !countryCodes.isBlank()) {
            uriBuilder.queryParam("countrycodes", countryCodes.trim());
        }

        try {
            respectProviderRateLimit();
            URI requestUri = uriBuilder.build().encode().toUri();
            ResponseEntity<String> response = executeGet(requestUri);
            if (!response.getStatusCode().is2xxSuccessful() || response.getBody() == null) {
                return unavailableResponse(
                        "Address search service returned an unexpected response. Try again or pick directly on the map.");
            }

            JsonNode arrayNode = objectMapper.readTree(response.getBody());
            List<GeocodingResultDto> results = new ArrayList<>();
            if (arrayNode.isArray()) {
                for (JsonNode item : arrayNode) {
                    GeocodingResultDto dto = mapNominatimNode(item);
                    if (dto != null) {
                        results.add(dto);
                    }
                }
            }

            GeocodingResponse payload = GeocodingResponse.builder()
                    .provider(provider)
                    .attribution(OSM_ATTRIBUTION)
                    .available(true)
                    .cached(false)
                    .errorMessage(results.isEmpty()
                            ? "No matching places found. Try including city or nearby landmark, or click directly on the map."
                            : null)
                    .results(results)
                    .build();
            putInCache(cacheKey, payload);
            return payload;
        } catch (Exception ex) {
            log.warn("Geocoding search failed for query '{}': {}", normalizedQuery, ex.getMessage());
            return unavailableResponse(
                    "Address search is temporarily unavailable. You can still click or drag markers on the map.");
        }
    }

    public GeocodingResponse reverseGeocode(double latitude, double longitude) {
        if (!Double.isFinite(latitude) || !Double.isFinite(longitude)
                || latitude < -90.0 || latitude > 90.0
                || longitude < -180.0 || longitude > 180.0) {
            throw new BadRequestException(
                    "Coordinates must be within valid latitude (-90..90) and longitude (-180..180) bounds.");
        }

        if ("NONE".equals(provider) || "DISABLED".equals(provider)) {
            return unavailableResponse("Reverse geocoding is disabled; enter an address label manually.");
        }

        String cacheKey = String.format(Locale.US, "reverse:%.5f,%.5f", latitude, longitude);
        GeocodingResponse cached = getFromCache(cacheKey);
        if (cached != null) {
            return GeocodingResponse.builder()
                    .provider(cached.getProvider())
                    .attribution(cached.getAttribution())
                    .available(cached.isAvailable())
                    .cached(true)
                    .errorMessage(cached.getErrorMessage())
                    .results(cached.getResults())
                    .build();
        }

        URI url = UriComponentsBuilder.fromUriString(nominatimBaseUrl + "/reverse")
                .queryParam("format", "jsonv2")
                .queryParam("lat", String.format(Locale.US, "%.6f", latitude))
                .queryParam("lon", String.format(Locale.US, "%.6f", longitude))
                .queryParam("addressdetails", "1")
                .queryParam("zoom", "18")
                .build()
                .encode()
                .toUri();

        try {
            respectProviderRateLimit();
            ResponseEntity<String> response = executeGet(url);
            if (!response.getStatusCode().is2xxSuccessful() || response.getBody() == null) {
                return unavailableResponse("Unable to look up street name right now. Map pin selection is saved.");
            }

            JsonNode root = objectMapper.readTree(response.getBody());
            if (root.has("error")) {
                return unavailableResponse("No street address found at this pin. You can type a label manually.");
            }

            GeocodingResultDto dto = mapNominatimNode(root);
            List<GeocodingResultDto> results = dto != null ? List.of(dto) : List.of();
            GeocodingResponse payload = GeocodingResponse.builder()
                    .provider(provider)
                    .attribution(OSM_ATTRIBUTION)
                    .available(true)
                    .cached(false)
                    .results(results)
                    .build();
            putInCache(cacheKey, payload);
            return payload;
        } catch (Exception ex) {
            log.warn("Reverse geocoding failed for {},{}: {}", latitude, longitude, ex.getMessage());
            return unavailableResponse(
                    "Address lookup temporarily unavailable. Your pinned map location is preserved.");
        }
    }

    protected ResponseEntity<String> executeGet(URI url) {
        HttpHeaders headers = new HttpHeaders();
        headers.set(HttpHeaders.USER_AGENT, userAgent);
        headers.setAccept(List.of(MediaType.APPLICATION_JSON));
        HttpEntity<Void> entity = new HttpEntity<>(headers);
        return restTemplate.exchange(url, HttpMethod.GET, entity, String.class);
    }

    private void respectProviderRateLimit() {
        if (minIntervalMs <= 0) {
            return;
        }
        synchronized (rateLimitLock) {
            long now = System.currentTimeMillis();
            long elapsed = now - lastExternalCallMs;
            if (lastExternalCallMs > 0 && elapsed < minIntervalMs) {
                try {
                    Thread.sleep(minIntervalMs - elapsed);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                }
            }
            lastExternalCallMs = System.currentTimeMillis();
        }
    }

    private GeocodingResultDto mapNominatimNode(JsonNode item) {
        if (item == null || !item.has("lat") || !item.has("lon")) {
            return null;
        }
        try {
            double lat = Double.parseDouble(item.path("lat").asText());
            double lon = Double.parseDouble(item.path("lon").asText());
            String displayName = item.path("display_name").asText("");
            JsonNode addr = item.path("address");

            String locality = firstNonBlank(
                    addr.path("neighbourhood").asText(""),
                    addr.path("suburb").asText(""),
                    addr.path("residential").asText(""),
                    addr.path("quarter").asText(""),
                    addr.path("city_district").asText(""));
            String city = firstNonBlank(
                    addr.path("city").asText(""),
                    addr.path("town").asText(""),
                    addr.path("village").asText(""),
                    addr.path("state_district").asText(""));
            String houseNum = addr.path("house_number").asText("").trim();
            String road = addr.path("road").asText("").trim();
            String streetLine = (!houseNum.isEmpty() && !road.isEmpty())
                    ? houseNum + " " + road
                    : road;
            String primaryFeature = firstNonBlank(
                    item.path("name").asText(""),
                    addr.path("amenity").asText(""),
                    addr.path("building").asText(""),
                    streetLine,
                    locality);

            String shortLabel = buildShortLabel(primaryFeature, locality, city, displayName);

            return GeocodingResultDto.builder()
                    .displayName(displayName.isBlank() ? shortLabel : displayName)
                    .shortLabel(shortLabel)
                    .latitude(lat)
                    .longitude(lon)
                    .category(item.path("category").asText(item.path("class").asText(null)))
                    .type(item.path("type").asText(null))
                    .locality(blankToNull(locality))
                    .city(blankToNull(city))
                    .postcode(blankToNull(addr.path("postcode").asText("")))
                    .build();
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private String buildShortLabel(String primary, String locality, String city, String fallbackDisplay) {
        List<String> parts = new ArrayList<>();
        if (primary != null && !primary.isBlank()) {
            parts.add(primary.trim());
        }
        if (locality != null && !locality.isBlank() && !locality.equalsIgnoreCase(primary)) {
            parts.add(locality.trim());
        }
        if (city != null && !city.isBlank() && !city.equalsIgnoreCase(primary) && !city.equalsIgnoreCase(locality)) {
            parts.add(city.trim());
        }
        if (!parts.isEmpty()) {
            return String.join(", ", parts);
        }
        if (fallbackDisplay != null && !fallbackDisplay.isBlank()) {
            String[] segments = fallbackDisplay.split(",");
            return segments.length >= 2
                    ? segments[0].trim() + ", " + segments[1].trim()
                    : segments[0].trim();
        }
        return "Pinned Map Location";
    }

    private GeocodingResponse unavailableResponse(String message) {
        return GeocodingResponse.builder()
                .provider(provider)
                .attribution(OSM_ATTRIBUTION)
                .available(false)
                .cached(false)
                .errorMessage(message)
                .results(List.of())
                .build();
    }

    private GeocodingResponse getFromCache(String key) {
        CacheEntry entry = cache.get(key);
        if (entry == null) {
            return null;
        }
        if (Instant.now().isAfter(entry.expiresAt())) {
            cache.remove(key);
            return null;
        }
        return entry.payload();
    }

    private void putInCache(String key, GeocodingResponse payload) {
        cache.put(key, new CacheEntry(payload, Instant.now().plusSeconds(cacheTtlSeconds)));
    }

    private String firstNonBlank(String... values) {
        for (String v : values) {
            if (v != null && !v.isBlank()) {
                return v;
            }
        }
        return "";
    }

    private String blankToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }

    private record CacheEntry(GeocodingResponse payload, Instant expiresAt) {
    }
}
