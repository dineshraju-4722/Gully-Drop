package com.gullydrop.dto.commuter;

import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.dto.user.TrustStatusDto;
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
public class CommuterAnalyticsDto {
    private Long commuterId;
    private Long activeTripsCount;
    private Long activeDeliveriesCount;
    private Long completedDeliveriesCount;
    private BigDecimal totalEarnedBounty;
    private BigDecimal pendingEscrowBounty;
    private BigDecimal availableWalletBalance;
    private TrustStatusDto trustStatus;
    private List<OrderDto> recentCompletedDeliveries;
}
