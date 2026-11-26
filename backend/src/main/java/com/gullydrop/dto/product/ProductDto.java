package com.gullydrop.dto.product;

import com.gullydrop.entity.Product;
import com.gullydrop.enums.PackageTier;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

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
    private Integer stockQuantity;
    private Integer lowStockThreshold;
    private Boolean lowStock;
    private String imageUrl;
    private List<String> galleryUrls;
    private BigDecimal averageRating;
    private Integer reviewCount;
    private String moderationStatus;
    private String moderationNote;
    private Instant createdAt;

    public static ProductDto fromEntity(Product product) {
        if (product == null) return null;
        Set<String> gallery = new LinkedHashSet<>();
        if (product.getImageUrl() != null && !product.getImageUrl().isBlank()) {
            gallery.add(product.getImageUrl().trim());
        }
        if (product.getGalleryUrls() != null && !product.getGalleryUrls().isBlank()) {
            Arrays.stream(product.getGalleryUrls().split("[\\n,|]+"))
                    .map(String::trim)
                    .filter(s -> !s.isBlank())
                    .forEach(gallery::add);
        }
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
                .stockQuantity(product.getStockQuantity() != null ? product.getStockQuantity() : 25)
                .lowStockThreshold(product.getLowStockThreshold() != null ? product.getLowStockThreshold() : 5)
                .lowStock((product.getStockQuantity() != null ? product.getStockQuantity() : 25)
                        <= (product.getLowStockThreshold() != null ? product.getLowStockThreshold() : 5))
                .imageUrl(product.getImageUrl())
                .galleryUrls(new ArrayList<>(gallery))
                .averageRating(product.getAverageRating() != null ? product.getAverageRating() : BigDecimal.ZERO)
                .reviewCount(product.getReviewCount() != null ? product.getReviewCount() : 0)
                .moderationStatus(product.getModerationStatus() != null ? product.getModerationStatus() : "APPROVED")
                .moderationNote(product.getModerationNote())
                .createdAt(product.getCreatedAt())
                .build();
    }
}
