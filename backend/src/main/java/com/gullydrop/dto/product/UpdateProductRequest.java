package com.gullydrop.dto.product;

import com.gullydrop.enums.PackageTier;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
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
public class UpdateProductRequest {
    private String title;
    private String description;

    @DecimalMin(value = "1.00", message = "Price must be at least ₹1.00")
    private BigDecimal price;

    private String category;
    private PackageTier packageTier;
    private Integer maxTransitMinutes;
    private Double pickupLatitude;
    private Double pickupLongitude;
    private String pickupAddress;

    @Min(value = 0, message = "Stock quantity cannot be negative")
    private Integer stockQuantity;

    @Min(value = 0, message = "Low stock threshold cannot be negative")
    private Integer lowStockThreshold;

    private Boolean isAvailable;
    private String imageUrl;
    private List<String> galleryUrls;
}
