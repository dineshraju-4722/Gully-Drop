package com.gullydrop.dto.commuter;

import com.gullydrop.enums.PackageTier;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SavedRouteRequest {

    @NotBlank(message = "Route name is required")
    private String routeName;

    @NotBlank(message = "Origin label is required")
    private String originLabel;

    @NotNull(message = "Origin latitude is required")
    private Double originLatitude;

    @NotNull(message = "Origin longitude is required")
    private Double originLongitude;

    @NotBlank(message = "Destination label is required")
    private String destinationLabel;

    @NotNull(message = "Destination latitude is required")
    private Double destinationLatitude;

    @NotNull(message = "Destination longitude is required")
    private Double destinationLongitude;

    @Builder.Default
    private String preferredDepartureTime = "09:00";

    @Builder.Default
    private String daysOfWeek = "MON-FRI";

    @Min(5)
    @Builder.Default
    private Integer maxDetourMinutes = 15;

    @NotNull(message = "Capacity tier is required")
    @Builder.Default
    private PackageTier capacityTier = PackageTier.BACKPACK;

    @Builder.Default
    private Boolean isActive = true;
}
