package com.gullydrop.dto.publicapi;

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
public class DeliveryEstimateRequest {

    @NotNull(message = "Pickup latitude is required")
    @DecimalMin("-90.0")
    @DecimalMax("90.0")
    private Double pickupLatitude;

    @NotNull(message = "Pickup longitude is required")
    @DecimalMin("-180.0")
    @DecimalMax("180.0")
    private Double pickupLongitude;

    @NotNull(message = "Drop latitude is required")
    @DecimalMin("-90.0")
    @DecimalMax("90.0")
    private Double dropLatitude;

    @NotNull(message = "Drop longitude is required")
    @DecimalMin("-180.0")
    @DecimalMax("180.0")
    private Double dropLongitude;

    @NotNull(message = "Package tier is required")
    private PackageTier packageTier;
}
