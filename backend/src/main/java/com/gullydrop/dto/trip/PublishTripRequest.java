package com.gullydrop.dto.trip;

import com.gullydrop.enums.PackageTier;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PublishTripRequest {

    @NotNull(message = "Origin latitude is required")
    private Double originLatitude;

    @NotNull(message = "Origin longitude is required")
    private Double originLongitude;

    @NotNull(message = "Destination latitude is required")
    private Double destinationLatitude;

    @NotNull(message = "Destination longitude is required")
    private Double destinationLongitude;

    @NotNull(message = "Departure time is required")
    private Instant departureTime;

    @Builder.Default
    private Integer maxDetourMinutes = 15;

    @NotNull(message = "Capacity tier is required")
    private PackageTier availableCapacityTier;
}
