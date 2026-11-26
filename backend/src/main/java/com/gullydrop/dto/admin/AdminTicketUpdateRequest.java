package com.gullydrop.dto.admin;

import com.gullydrop.enums.TicketStatus;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminTicketUpdateRequest {
    @NotNull(message = "Ticket status is required")
    private TicketStatus status;
    private String resolutionNote;
}
