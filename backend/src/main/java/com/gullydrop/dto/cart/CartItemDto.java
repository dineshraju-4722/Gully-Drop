package com.gullydrop.dto.cart;

import com.gullydrop.entity.CartItem;
import com.gullydrop.entity.Product;
import com.gullydrop.enums.PackageTier;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CartItemDto {
    private Long id;
    private Long productId;
    private String title;
    private String category;
    private PackageTier packageTier;
    private Long sellerId;
    private String sellerName;
    private String pickupAddress;
    private Double pickupLatitude;
    private Double pickupLongitude;
    private BigDecimal unitPrice;
    private Integer quantity;
    private BigDecimal lineTotal;
    private Integer stockQuantity;
    private Boolean isAvailable;
    private String imageUrl;

    public static CartItemDto fromEntity(CartItem item) {
        Product p = item.getProduct();
        BigDecimal price = p.getPrice() != null ? p.getPrice() : BigDecimal.ZERO;
        int qty = item.getQuantity() != null ? item.getQuantity() : 1;
        return CartItemDto.builder()
                .id(item.getId())
                .productId(p.getId())
                .title(p.getTitle())
                .category(p.getCategory())
                .packageTier(p.getPackageTier())
                .sellerId(p.getSeller().getId())
                .sellerName(p.getSeller().getFullName())
                .pickupAddress(p.getPickupAddress())
                .pickupLatitude(p.getPickupLocation() != null ? p.getPickupLocation().getY() : null)
                .pickupLongitude(p.getPickupLocation() != null ? p.getPickupLocation().getX() : null)
                .unitPrice(price)
                .quantity(qty)
                .lineTotal(price.multiply(BigDecimal.valueOf(qty)))
                .stockQuantity(p.getStockQuantity())
                .isAvailable(p.getIsAvailable())
                .imageUrl(p.getImageUrl())
                .build();
    }
}
