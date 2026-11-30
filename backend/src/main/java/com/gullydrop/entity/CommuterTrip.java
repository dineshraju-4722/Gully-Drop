package com.gullydrop.entity;

import com.gullydrop.enums.PackageTier;
import com.gullydrop.enums.TripStatus;
import jakarta.persistence.*;
import lombok.*;
import org.locationtech.jts.geom.LineString;
import org.locationtech.jts.geom.Point;

import java.time.Instant;

@Entity
@Table(name = "commuter_trips")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CommuterTrip {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "commuter_id", nullable = false)
    private User commuter;

    @Column(name = "origin_point", columnDefinition = "GEOMETRY(Point, 4326)", nullable = false)
    private Point originPoint;

    @Column(name = "destination_point", columnDefinition = "GEOMETRY(Point, 4326)", nullable = false)
    private Point destinationPoint;

    @Column(name = "route_path", columnDefinition = "GEOMETRY(LineString, 4326)", nullable = false)
    private LineString routePath;

    @Column(name = "origin_address", length = 255)
    private String originAddress;

    @Column(name = "destination_address", length = 255)
    private String destinationAddress;

    @Column(name = "route_distance_km")
    private Double routeDistanceKm;

    @Column(name = "route_duration_minutes")
    private Double routeDurationMinutes;

    @Column(name = "routing_source", length = 40)
    private String routingSource;

    @Column(name = "departure_time", nullable = false)
    private Instant departureTime;

    @Column(name = "max_detour_minutes", nullable = false)
    @Builder.Default
    private Integer maxDetourMinutes = 15;

    @Enumerated(EnumType.STRING)
    @Column(name = "available_capacity_tier", nullable = false, length = 30)
    private PackageTier availableCapacityTier;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private TripStatus status = TripStatus.OPEN;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = Instant.now();
        updatedAt = Instant.now();
        if (maxDetourMinutes == null) {
            maxDetourMinutes = 15;
        }
        if (status == null) {
            status = TripStatus.OPEN;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }
}
