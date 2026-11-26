package com.gullydrop.entity;

import com.gullydrop.enums.OrderStatus;
import jakarta.persistence.*;
import lombok.*;
import org.locationtech.jts.geom.Point;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "orders")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "buyer_id", nullable = false)
    private User buyer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "seller_id", nullable = false)
    private User seller;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "commuter_id")
    private User commuter;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trip_id")
    private CommuterTrip trip;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(name = "drop_location", columnDefinition = "GEOMETRY(Point, 4326)", nullable = false)
    private Point dropLocation;

    @Column(name = "drop_address", nullable = false)
    private String dropAddress;

    @Column(name = "item_amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal itemAmount;

    @Column(name = "delivery_fee", nullable = false, precision = 10, scale = 2)
    private BigDecimal deliveryFee;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private OrderStatus status = OrderStatus.CREATED;

    @Column(name = "pickup_otp_hash")
    private String pickupOtpHash;

    @Column(name = "delivery_otp_hash")
    private String deliveryOtpHash;

    @Column(name = "pickup_photo_url")
    private String pickupPhotoUrl;

    @Column(name = "delivery_photo_url")
    private String deliveryPhotoUrl;

    @Column(nullable = false)
    @Builder.Default
    private Integer quantity = 1;

    @Column(name = "order_group_id", length = 64)
    private String orderGroupId;

    @Column(name = "cancellation_reason", length = 500)
    private String cancellationReason;

    @Column(name = "refund_requested", nullable = false)
    @Builder.Default
    private Boolean refundRequested = false;

    @Column(name = "refund_reason", length = 500)
    private String refundReason;

    @Column(name = "seller_prep_confirmed", nullable = false)
    @Builder.Default
    private Boolean sellerPrepConfirmed = false;

    @Version
    @Column(nullable = false)
    @Builder.Default
    private Long version = 0L;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = Instant.now();
        updatedAt = Instant.now();
        if (status == null) {
            status = OrderStatus.CREATED;
        }
        if (quantity == null || quantity < 1) {
            quantity = 1;
        }
        if (refundRequested == null) {
            refundRequested = false;
        }
        if (sellerPrepConfirmed == null) {
            sellerPrepConfirmed = false;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }
}
