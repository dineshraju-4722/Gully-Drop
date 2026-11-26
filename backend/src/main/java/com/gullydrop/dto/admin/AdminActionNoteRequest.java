package com.gullydrop.dto.admin;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminActionNoteRequest {
    @NotBlank(message = "Reason or action note is required")
    private String reason;
}
