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
public class CheckoutPreviewDto {
    private String dropAddress;
    private Double dropLatitude;
    private Double dropLongitude;
    private List<CartSellerGroupDto> sellerGroups;
    private BigDecimal totalItemAmount;
    private BigDecimal totalDeliveryFee;
    private BigDecimal grandTotal;
    private BigDecimal walletAvailableBalance;
    private Boolean sufficientBalance;
    private Boolean canCheckout;
    private List<String> warnings;
}
