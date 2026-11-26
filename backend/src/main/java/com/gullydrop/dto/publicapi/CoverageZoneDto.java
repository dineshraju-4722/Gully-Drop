package com.gullydrop.dto.publicapi;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CoverageZoneDto {
    private String id;
    private String city;
    private String corridorName;
    private String neighborhoods;
    private double startLatitude;
    private double startLongitude;
    private double endLatitude;
    private double endLongitude;
    private int corridorRadiusMeters;
    private String statusLabel;
    private boolean isDemoZone;
}
