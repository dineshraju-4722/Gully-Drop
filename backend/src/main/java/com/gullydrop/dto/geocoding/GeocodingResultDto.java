package com.gullydrop.dto.geocoding;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GeocodingResultDto {
    private String displayName;
    private String shortLabel;
    private Double latitude;
    private Double longitude;
    private String category;
    private String type;
    private String locality;
    private String city;
    private String postcode;
}
