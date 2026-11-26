package com.gullydrop.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminDisputeResolutionRequest {
    @Pattern(regexp = "UNDER_REVIEW|RESOLVED_REFUND|RESOLVED_RELEASE|REJECTED", message = "Invalid dispute status")
    private String status;

    @NotBlank(message = "Resolution note is required")
    private String resolutionNote;
}
