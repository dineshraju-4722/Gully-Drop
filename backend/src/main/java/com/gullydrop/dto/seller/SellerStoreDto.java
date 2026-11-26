package com.gullydrop.dto.seller;

import com.gullydrop.entity.SellerStore;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SellerStoreDto {
    private Long id;
    private Long sellerId;
    private String storeName;
    private String tagline;
    private String description;
    private String primaryCategory;
    private String logoUrl;
    private String bannerUrl;
    private String addressLine;
    private Double latitude;
    private Double longitude;
    private String openingHours;
    private Boolean isOpen;
    private Boolean onHoliday;
    private String holidayNote;
    private Instant updatedAt;

    public static SellerStoreDto fromEntity(SellerStore store) {
        if (store == null) return null;
        return SellerStoreDto.builder()
                .id(store.getId())
                .sellerId(store.getSeller().getId())
                .storeName(store.getStoreName())
                .tagline(store.getTagline())
                .description(store.getDescription())
                .primaryCategory(store.getPrimaryCategory())
                .logoUrl(store.getLogoUrl())
                .bannerUrl(store.getBannerUrl())
                .addressLine(store.getAddressLine())
                .latitude(store.getLatitude())
                .longitude(store.getLongitude())
                .openingHours(store.getOpeningHours())
                .isOpen(Boolean.TRUE.equals(store.getIsOpen()))
                .onHoliday(Boolean.TRUE.equals(store.getOnHoliday()))
                .holidayNote(store.getHolidayNote())
                .updatedAt(store.getUpdatedAt())
                .build();
    }
}
