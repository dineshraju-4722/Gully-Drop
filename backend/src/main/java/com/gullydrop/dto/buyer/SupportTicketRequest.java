package com.gullydrop.dto.buyer;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SupportTicketRequest {

    private Long orderId;

    @NotBlank(message = "Category is required")
    @Size(max = 60)
    private String category;

    @NotBlank(message = "Subject is required")
    @Size(min = 4, max = 150, message = "Subject must be between 4 and 150 characters")
    private String subject;

    @NotBlank(message = "Description is required")
    @Size(min = 10, max = 3000, message = "Description must be between 10 and 3000 characters")
    private String description;
}
