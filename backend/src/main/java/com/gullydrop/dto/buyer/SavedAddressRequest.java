package com.gullydrop.dto.buyer;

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
public class SavedAddressRequest {

    @NotBlank(message = "Address label is required (e.g., Home, Work)")
    @Size(max = 60)
    private String label;

    @NotBlank(message = "Recipient name is required")
    @Size(max = 100)
    private String recipientName;

    @NotBlank(message = "Contact phone is required")
    @Size(max = 20)
    private String phone;

    @NotBlank(message = "Address line is required")
    @Size(max = 255)
    private String addressLine;

    @Size(max = 150)
    private String landmark;

    @NotNull(message = "Latitude is required")
    private Double latitude;

    @NotNull(message = "Longitude is required")
    private Double longitude;

    @Builder.Default
    private Boolean isDefault = false;
}
