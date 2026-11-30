package com.gullydrop.dto.trip;

import com.gullydrop.entity.CommuterTrip;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.enums.TripStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TripDto {
    private Long id;
    private Long commuterId;
    private String commuterName;
    private Double originLatitude;
    private Double originLongitude;
    private Double destinationLatitude;
    private Double destinationLongitude;
    private String originAddress;
    private String destinationAddress;
    private Double routeDistanceKm;
    private Double routeDurationMinutes;
    private String routingSource;
    private Instant departureTime;
    private Integer maxDetourMinutes;
    private PackageTier availableCapacityTier;
    private TripStatus status;
    private Instant createdAt;

    public static TripDto fromEntity(CommuterTrip trip) {
        if (trip == null) return null;
        return TripDto.builder()
                .id(trip.getId())
                .commuterId(trip.getCommuter().getId())
                .commuterName(trip.getCommuter().getFullName())
                .originLatitude(trip.getOriginPoint() != null ? trip.getOriginPoint().getY() : null)
                .originLongitude(trip.getOriginPoint() != null ? trip.getOriginPoint().getX() : null)
                .destinationLatitude(trip.getDestinationPoint() != null ? trip.getDestinationPoint().getY() : null)
                .destinationLongitude(trip.getDestinationPoint() != null ? trip.getDestinationPoint().getX() : null)
                .originAddress(trip.getOriginAddress())
                .destinationAddress(trip.getDestinationAddress())
                .routeDistanceKm(trip.getRouteDistanceKm())
                .routeDurationMinutes(trip.getRouteDurationMinutes())
                .routingSource(trip.getRoutingSource())
                .departureTime(trip.getDepartureTime())
                .maxDetourMinutes(trip.getMaxDetourMinutes())
                .availableCapacityTier(trip.getAvailableCapacityTier())
                .status(trip.getStatus())
                .createdAt(trip.getCreatedAt())
                .build();
    }
}
