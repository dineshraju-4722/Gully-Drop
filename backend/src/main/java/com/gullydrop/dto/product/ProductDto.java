package com.gullydrop.dto.product;

import com.gullydrop.entity.Product;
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
public class ProductDto {
    private Long id;
    private Long sellerId;
    private String sellerName;
    private String title;
    private String description;
    private BigDecimal price;
    private String category;
    private PackageTier packageTier;
    private Integer maxTransitMinutes;
    private Double pickupLatitude;
    private Double pickupLongitude;
    private String pickupAddress;
    private Boolean isAvailable;
    private Instant createdAt;

    public static ProductDto fromEntity(Product product) {
        if (product == null) return null;
        return ProductDto.builder()
                .id(product.getId())
                .sellerId(product.getSeller().getId())
                .sellerName(product.getSeller().getFullName())
                .title(product.getTitle())
                .description(product.getDescription())
                .price(product.getPrice())
                .category(product.getCategory())
                .packageTier(product.getPackageTier())
                .maxTransitMinutes(product.getMaxTransitMinutes())
                .pickupLatitude(product.getPickupLocation() != null ? product.getPickupLocation().getY() : null)
                .pickupLongitude(product.getPickupLocation() != null ? product.getPickupLocation().getX() : null)
                .pickupAddress(product.getPickupAddress())
                .isAvailable(product.getIsAvailable())
                .createdAt(product.getCreatedAt())
                .build();
    }
}
