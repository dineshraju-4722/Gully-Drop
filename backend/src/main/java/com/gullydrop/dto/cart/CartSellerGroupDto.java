package com.gullydrop.dto.cart;

import com.gullydrop.enums.PackageTier;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CartSellerGroupDto {
    private Long sellerId;
    private String sellerName;
    private String pickupAddress;
    private Double pickupLatitude;
    private Double pickupLongitude;
    private List<CartItemDto> items;
    private BigDecimal subtotal;
    private BigDecimal suggestedDeliveryFee;
    private Double estimatedTransitMinutes;
    private String routingSource;
    private PackageTier requiredTier;
}
