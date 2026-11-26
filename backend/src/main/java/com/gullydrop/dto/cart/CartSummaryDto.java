package com.gullydrop.dto.cart;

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
public class CartSummaryDto {
    private List<CartItemDto> items;
    private List<CartSellerGroupDto> sellerGroups;
    private Integer totalItemCount;
    private BigDecimal totalItemAmount;
    private List<String> warnings;
}
