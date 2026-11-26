package com.gullydrop.dto.commuter;

import com.gullydrop.entity.CommuterVehicle;
import com.gullydrop.enums.PackageTier;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CommuterVehicleDto {
    private Long id;
    private String vehicleType;
    private String modelName;
    private String registrationNumber;
    private PackageTier capacityTier;
    private String color;
    private Boolean isPrimary;
    private Instant updatedAt;

    public static CommuterVehicleDto fromEntity(CommuterVehicle v) {
        return CommuterVehicleDto.builder()
                .id(v.getId())
                .vehicleType(v.getVehicleType())
                .modelName(v.getModelName())
                .registrationNumber(v.getRegistrationNumber())
                .capacityTier(v.getCapacityTier())
                .color(v.getColor())
                .isPrimary(Boolean.TRUE.equals(v.getIsPrimary()))
                .updatedAt(v.getUpdatedAt())
                .build();
    }
}
