package com.gullydrop.dto.chat;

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
public class SendMessageRequest {

    private Long orderId;

    @NotBlank(message = "Message text is required")
    @Size(max = 1000, message = "Message text cannot exceed 1000 characters")
    private String messageText;
}
