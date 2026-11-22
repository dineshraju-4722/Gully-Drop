package com.gullydrop.dto.wallet;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TopUpRequest {

    @NotNull(message = "Top-up amount is required")
    @DecimalMin(value = "1.00", message = "Minimum top-up amount is ₹1.00")
    @Digits(integer = 10, fraction = 2, message = "Amount format must have at most 2 decimal places")
    private BigDecimal amount;
}
