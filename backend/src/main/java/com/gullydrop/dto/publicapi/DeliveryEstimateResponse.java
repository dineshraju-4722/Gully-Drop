package com.gullydrop.dto.publicapi;

import com.gullydrop.enums.PackageTier;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DeliveryEstimateResponse {
    private Double distanceKm;
    private Double estimatedTransitMinutes;
    private String routingSource;
    private String routingNote;
    private PackageTier packageTier;
    private BigDecimal baseFee;
    private BigDecimal distanceFee;
    private BigDecimal tierSurcharge;
    private BigDecimal suggestedDeliveryBounty;
    private BigDecimal minimumAllowedFee;
    private List<double[]> routeCoordinates;
}
