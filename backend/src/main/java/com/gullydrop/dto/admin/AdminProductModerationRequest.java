package com.gullydrop.dto.admin;

import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminProductModerationRequest {
    @Pattern(regexp = "APPROVED|FLAGGED|REMOVED", message = "Moderation status must be APPROVED, FLAGGED, or REMOVED")
    private String moderationStatus;
    private String moderationNote;
}
