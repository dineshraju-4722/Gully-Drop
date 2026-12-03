package com.gullydrop.dto.order;

import com.gullydrop.entity.Order;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.enums.PackageTier;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderDto {
    private Long id;
    private Long buyerId;
    private String buyerName;
    private Long sellerId;
    private String sellerName;
    private Long commuterId;
    private String commuterName;
    private Long tripId;
    private Long productId;
    private String productTitle;
    private PackageTier packageTier;
    private BigDecimal itemAmount;
    private BigDecimal deliveryFee;
    private BigDecimal totalAmount;
    private Double dropLatitude;
    private Double dropLongitude;
    private String dropAddress;
    private Double pickupLatitude;
    private Double pickupLongitude;
    private String pickupAddress;
    private OrderStatus status;
    private String pickupPhotoUrl;
    private String deliveryPhotoUrl;
    private Integer quantity;
    private String orderGroupId;
    private String cancellationReason;
    private Boolean refundRequested;
    private String refundReason;
    private Boolean sellerPrepConfirmed;
    private Instant createdAt;
    private Instant updatedAt;

    public static OrderDto fromEntity(Order order) {
        if (order == null)
            return null;
        BigDecimal item = order.getItemAmount() != null ? order.getItemAmount() : BigDecimal.ZERO;
        BigDecimal fee = order.getDeliveryFee() != null ? order.getDeliveryFee() : BigDecimal.ZERO;
        return OrderDto.builder()
                .id(order.getId())
                .buyerId(order.getBuyer().getId())
                .buyerName(order.getBuyer().getFullName())
                .sellerId(order.getSeller().getId())
                .sellerName(order.getSeller().getFullName())
                .commuterId(order.getCommuter() != null ? order.getCommuter().getId() : null)
                .commuterName(order.getCommuter() != null ? order.getCommuter().getFullName() : null)
                .tripId(order.getTrip() != null ? order.getTrip().getId() : null)
                .productId(order.getProduct().getId())
                .productTitle(order.getProduct().getTitle())
                .packageTier(order.getProduct().getPackageTier())
                .itemAmount(item)
                .deliveryFee(fee)
                .totalAmount(item.add(fee))
                .dropLatitude(order.getDropLocation() != null ? order.getDropLocation().getY() : null)
                .dropLongitude(order.getDropLocation() != null ? order.getDropLocation().getX() : null)
                .dropAddress(order.getDropAddress())
                .pickupLatitude(
                        order.getProduct().getPickupLocation() != null ? order.getProduct().getPickupLocation().getY()
                                : null)
                .pickupLongitude(
                        order.getProduct().getPickupLocation() != null ? order.getProduct().getPickupLocation().getX()
                                : null)
                .pickupAddress(order.getProduct().getPickupAddress())
                .status(order.getStatus())
                .pickupPhotoUrl(order.getPickupPhotoUrl())
                .deliveryPhotoUrl(order.getDeliveryPhotoUrl())
                .quantity(order.getQuantity() != null ? order.getQuantity() : 1)
                .orderGroupId(order.getOrderGroupId())
                .cancellationReason(order.getCancellationReason())
                .refundRequested(Boolean.TRUE.equals(order.getRefundRequested()))
                .refundReason(order.getRefundReason())
                .sellerPrepConfirmed(Boolean.TRUE.equals(order.getSellerPrepConfirmed()))
                .createdAt(order.getCreatedAt())
                .updatedAt(order.getUpdatedAt())
                .build();
    }
}
