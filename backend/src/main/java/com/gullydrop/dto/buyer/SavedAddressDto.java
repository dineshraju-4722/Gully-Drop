package com.gullydrop.dto.buyer;

import com.gullydrop.entity.SavedAddress;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SavedAddressDto {
    private Long id;
    private String label;
    private String recipientName;
    private String phone;
    private String addressLine;
    private String landmark;
    private Double latitude;
    private Double longitude;
    private Boolean isDefault;
    private Instant updatedAt;

    public static SavedAddressDto fromEntity(SavedAddress address) {
        return SavedAddressDto.builder()
                .id(address.getId())
                .label(address.getLabel())
                .recipientName(address.getRecipientName())
                .phone(address.getPhone())
                .addressLine(address.getAddressLine())
                .landmark(address.getLandmark())
                .latitude(address.getLatitude())
                .longitude(address.getLongitude())
                .isDefault(Boolean.TRUE.equals(address.getIsDefault()))
                .updatedAt(address.getUpdatedAt())
                .build();
    }
}
