package com.gullydrop.dto.commuter;

import com.gullydrop.enums.PackageTier;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CommuterVehicleRequest {

    @NotBlank(message = "Vehicle type is required")
    @Pattern(regexp = "WALK_TRANSIT|BICYCLE|TWO_WHEELER|CAR", message = "Vehicle type must be WALK_TRANSIT, BICYCLE, TWO_WHEELER, or CAR")
    private String vehicleType;

    @NotBlank(message = "Vehicle / model description is required")
    private String modelName;

    private String registrationNumber;

    @NotNull(message = "Capacity tier is required")
    private PackageTier capacityTier;

    private String color;

    @Builder.Default
    private Boolean isPrimary = false;
}
