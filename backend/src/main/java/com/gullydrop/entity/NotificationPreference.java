package com.gullydrop.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "notification_preferences")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationPreference {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "order_updates", nullable = false)
    @Builder.Default
    private Boolean orderUpdates = true;

    @Column(name = "escrow_alerts", nullable = false)
    @Builder.Default
    private Boolean escrowAlerts = true;

    @Column(name = "marketing_updates", nullable = false)
    @Builder.Default
    private Boolean marketingUpdates = false;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    @PreUpdate
    protected void onSave() {
        updatedAt = Instant.now();
        if (orderUpdates == null) orderUpdates = true;
        if (escrowAlerts == null) escrowAlerts = true;
        if (marketingUpdates == null) marketingUpdates = false;
    }
}
