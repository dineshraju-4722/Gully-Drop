package com.gullydrop.dto.product;

import com.gullydrop.enums.KycStatus;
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
public class StorefrontDto {
    private Long sellerId;
    private String sellerName;
    private KycStatus kycStatus;
    private Integer trustScore;
    private Integer completedTripsCount;
    private Integer productCount;
    private BigDecimal averageSellerRating;
    private Integer sellerReviewCount;
    private String pickupAddress;
    private Double pickupLatitude;
    private Double pickupLongitude;
    private String tagline;
    private String description;
    private String primaryCategory;
    private String logoUrl;
    private String bannerUrl;
    private String openingHours;
    private Boolean isOpen;
    private Boolean onHoliday;
    private String holidayNote;
    private List<ProductDto> products;
}
