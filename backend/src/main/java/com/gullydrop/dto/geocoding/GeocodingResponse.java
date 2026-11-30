package com.gullydrop.dto.geocoding;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GeocodingResponse {
    private String provider;
    private String attribution;
    private boolean available;
    private boolean cached;
    private String errorMessage;
    private List<GeocodingResultDto> results;
}
