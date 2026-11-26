package com.gullydrop.dto.publicapi;

import jakarta.validation.constraints.Email;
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
public class ContactInquiryRequest {

    @NotBlank(message = "Full name is required")
    @Size(max = 100)
    private String name;

    @NotBlank(message = "Email address is required")
    @Email(message = "Valid email is required")
    private String email;

    @NotBlank(message = "Topic is required")
    @Size(max = 80)
    private String topic;

    @NotBlank(message = "Message is required")
    @Size(min = 10, max = 2000, message = "Message must be between 10 and 2000 characters")
    private String message;
}
