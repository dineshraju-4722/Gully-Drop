package com.gullydrop.dto.user;

import com.gullydrop.enums.KycStatus;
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
    private KycStatus kycStatus;
    private boolean canAcceptOrders;
    private String badgeLevel;
    private BigDecimal maxAllowedOrderAmount;
    private boolean isUnrestricted;
    private String restrictionReason;
}
