package com.gullydrop.dto.commuter;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DeliveryIssueRequest {

    @NotNull(message = "Order ID is required")
    private Long orderId;

    @NotBlank(message = "Issue type is required")
    private String issueType;

    @Pattern(regexp = "LOW|MEDIUM|HIGH", message = "Severity must be LOW, MEDIUM, or HIGH")
    @Builder.Default
    private String severity = "MEDIUM";

    @NotBlank(message = "Issue description notes are required")
    private String notes;
}
