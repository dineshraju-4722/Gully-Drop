package com.gullydrop.dto.seller;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SellerStoreRequest {

    @NotBlank(message = "Store name is required")
    @Size(max = 150)
    private String storeName;

    @Size(max = 200)
    private String tagline;

    private String description;

    @Size(max = 80)
    private String primaryCategory;

    private String logoUrl;
    private String bannerUrl;

    @NotBlank(message = "Store address line is required")
    private String addressLine;

    @NotNull(message = "Store latitude is required")
    private Double latitude;

    @NotNull(message = "Store longitude is required")
    private Double longitude;

    @Builder.Default
    private String openingHours = "09:00 - 21:00";

    @Builder.Default
    private Boolean isOpen = true;

    @Builder.Default
    private Boolean onHoliday = false;

    private String holidayNote;
}
