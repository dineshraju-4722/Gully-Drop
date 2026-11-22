package com.gullydrop.dto.user;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class KycSubmitRequest {

    @NotBlank(message = "KYC document URL is required")
    private String docUrl;
}
