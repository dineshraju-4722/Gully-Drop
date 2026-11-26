package com.gullydrop.entity;

import com.gullydrop.enums.PackageTier;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "saved_routes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SavedRoute {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "route_name", nullable = false, length = 120)
    private String routeName;

    @Column(name = "origin_label", nullable = false, length = 150)
    private String originLabel;

    @Column(name = "origin_latitude", nullable = false)
    private Double originLatitude;

    @Column(name = "origin_longitude", nullable = false)
    private Double originLongitude;

    @Column(name = "destination_label", nullable = false, length = 150)
    private String destinationLabel;

    @Column(name = "destination_latitude", nullable = false)
    private Double destinationLatitude;

    @Column(name = "destination_longitude", nullable = false)
    private Double destinationLongitude;

    @Column(name = "preferred_departure_time", nullable = false, length = 20)
    @Builder.Default
    private String preferredDepartureTime = "09:00";

    @Column(name = "days_of_week", nullable = false, length = 60)
    @Builder.Default
    private String daysOfWeek = "MON-FRI";

    @Column(name = "max_detour_minutes", nullable = false)
    @Builder.Default
    private Integer maxDetourMinutes = 15;

    @Enumerated(EnumType.STRING)
    @Column(name = "capacity_tier", nullable = false, length = 30)
    @Builder.Default
    private PackageTier capacityTier = PackageTier.BACKPACK;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = Instant.now();
        updatedAt = Instant.now();
        if (preferredDepartureTime == null) preferredDepartureTime = "09:00";
        if (daysOfWeek == null) daysOfWeek = "MON-FRI";
        if (maxDetourMinutes == null) maxDetourMinutes = 15;
        if (capacityTier == null) capacityTier = PackageTier.BACKPACK;
        if (isActive == null) isActive = true;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }
}
