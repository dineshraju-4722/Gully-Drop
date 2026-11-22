package com.gullydrop.dto.user;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TrustStatusDto {
    private Long userId;
    private Integer trustScore;
    private Integer completedTripsCount;
    private String badgeLevel;
    private BigDecimal maxAllowedOrderAmount;
    private boolean isUnrestricted;
}
