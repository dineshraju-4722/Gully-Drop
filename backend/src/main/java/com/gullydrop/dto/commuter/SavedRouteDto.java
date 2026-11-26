package com.gullydrop.dto.commuter;

import com.gullydrop.entity.SavedRoute;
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
public class SavedRouteDto {
    private Long id;
    private String routeName;
    private String originLabel;
    private Double originLatitude;
    private Double originLongitude;
    private String destinationLabel;
    private Double destinationLatitude;
    private Double destinationLongitude;
    private String preferredDepartureTime;
    private String daysOfWeek;
    private Integer maxDetourMinutes;
    private PackageTier capacityTier;
    private Boolean isActive;
    private Instant updatedAt;

    public static SavedRouteDto fromEntity(SavedRoute r) {
        return SavedRouteDto.builder()
                .id(r.getId())
                .routeName(r.getRouteName())
                .originLabel(r.getOriginLabel())
                .originLatitude(r.getOriginLatitude())
                .originLongitude(r.getOriginLongitude())
                .destinationLabel(r.getDestinationLabel())
                .destinationLatitude(r.getDestinationLatitude())
                .destinationLongitude(r.getDestinationLongitude())
                .preferredDepartureTime(r.getPreferredDepartureTime())
                .daysOfWeek(r.getDaysOfWeek())
                .maxDetourMinutes(r.getMaxDetourMinutes())
                .capacityTier(r.getCapacityTier())
                .isActive(Boolean.TRUE.equals(r.getIsActive()))
                .updatedAt(r.getUpdatedAt())
                .build();
    }
}
