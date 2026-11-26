package com.gullydrop.dto.seller;

import com.gullydrop.dto.product.ProductDto;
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
public class SellerAnalyticsDto {
    private Long sellerId;
    private Long totalProducts;
    private Long activeProducts;
    private Long lowStockCount;
    private Long totalOrders;
    private Long pendingPickupOrders;
    private Long completedOrders;
    private BigDecimal realizedRevenue;
    private BigDecimal pendingEscrowRevenue;
    private BigDecimal availableWalletBalance;
    private Map<String, Long> ordersByStatus;
    private List<ProductSalesRow> topProducts;
    private List<ProductDto> lowStockProducts;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ProductSalesRow {
        private Long productId;
        private String title;
        private Long unitsSold;
        private BigDecimal grossRevenue;
    }
}
