package com.gullydrop.entity;

import com.gullydrop.enums.PackageTier;
import jakarta.persistence.*;
import lombok.*;
import org.locationtech.jts.geom.Point;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "products")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "seller_id", nullable = false)
    private User seller;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Column(nullable = false, length = 50)
    private String category;

    @Enumerated(EnumType.STRING)
    @Column(name = "package_tier", nullable = false, length = 30)
    private PackageTier packageTier;

    @Column(name = "max_transit_minutes", nullable = false)
    @Builder.Default
    private Integer maxTransitMinutes = 60;

    @Column(name = "pickup_location", columnDefinition = "GEOMETRY(Point, 4326)", nullable = false)
    private Point pickupLocation;

    @Column(name = "pickup_address", nullable = false)
    private String pickupAddress;

    @Column(name = "is_available", nullable = false)
    @Builder.Default
    private Boolean isAvailable = true;

    @Column(name = "stock_quantity", nullable = false)
    @Builder.Default
    private Integer stockQuantity = 25;

    @Column(name = "low_stock_threshold", nullable = false)
    @Builder.Default
    private Integer lowStockThreshold = 5;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "gallery_urls", columnDefinition = "TEXT")
    private String galleryUrls;

    @Column(name = "average_rating", nullable = false, precision = 3, scale = 2)
    @Builder.Default
    private BigDecimal averageRating = BigDecimal.ZERO.setScale(2);

    @Column(name = "review_count", nullable = false)
    @Builder.Default
    private Integer reviewCount = 0;

    @Column(name = "moderation_status", nullable = false, length = 20)
    @Builder.Default
    private String moderationStatus = "APPROVED";

    @Column(name = "moderation_note", length = 500)
    private String moderationNote;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = Instant.now();
        updatedAt = Instant.now();
        if (isAvailable == null) {
            isAvailable = true;
        }
        if (maxTransitMinutes == null) {
            maxTransitMinutes = 60;
        }
        if (stockQuantity == null) {
            stockQuantity = 25;
        }
        if (lowStockThreshold == null) {
            lowStockThreshold = 5;
        }
        if (averageRating == null) {
            averageRating = BigDecimal.ZERO;
        }
        if (reviewCount == null) {
            reviewCount = 0;
        }
        if (moderationStatus == null || moderationStatus.isBlank()) {
            moderationStatus = "APPROVED";
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }
}
