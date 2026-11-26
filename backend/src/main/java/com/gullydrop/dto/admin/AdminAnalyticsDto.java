package com.gullydrop.dto.admin;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminAnalyticsDto {
    private long totalUsers;
    private long suspendedUsers;
    private long pendingKycCount;
    private long totalProducts;
    private long flaggedProducts;
    private long totalOrders;
    private long activeOrders;
    private long completedOrders;
    private long cancelledOrders;
    private BigDecimal totalAvailableBalances;
    private BigDecimal totalLockedEscrow;
    private BigDecimal totalSettledOrderVolume;
    private long openDisputesCount;
    private long openTicketsCount;
    private Map<String, Long> ordersByStatus;
    private List<AdminAuditLogDto> recentAuditLogs;
}
