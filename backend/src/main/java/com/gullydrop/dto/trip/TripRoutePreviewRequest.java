package com.gullydrop.dto.trip;

import com.gullydrop.enums.PackageTier;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TripRoutePreviewRequest {

    @NotNull(message = "Starting latitude is required")
    @DecimalMin(value = "-90.0", message = "Starting latitude must be >= -90")
    @DecimalMax(value = "90.0", message = "Starting latitude must be <= 90")
    private Double originLatitude;

    @NotNull(message = "Starting longitude is required")
    @DecimalMin(value = "-180.0", message = "Starting longitude must be >= -180")
    @DecimalMax(value = "180.0", message = "Starting longitude must be <= 180")
    private Double originLongitude;

    @NotNull(message = "Destination latitude is required")
    @DecimalMin(value = "-90.0", message = "Destination latitude must be >= -90")
    @DecimalMax(value = "90.0", message = "Destination latitude must be <= 90")
    private Double destinationLatitude;

    @NotNull(message = "Destination longitude is required")
    @DecimalMin(value = "-180.0", message = "Destination longitude must be >= -180")
    @DecimalMax(value = "180.0", message = "Destination longitude must be <= 180")
    private Double destinationLongitude;

    @Builder.Default
    private Integer maxDetourMinutes = 15;

    private PackageTier availableCapacityTier;
}
