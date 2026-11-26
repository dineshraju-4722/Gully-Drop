package com.gullydrop.dto.cart;

import com.gullydrop.dto.order.OrderDto;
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
public class CheckoutResultDto {
    private String orderGroupId;
    private List<OrderDto> orders;
    private BigDecimal totalItemAmount;
    private BigDecimal totalDeliveryFee;
    private BigDecimal totalPaid;
    private BigDecimal remainingWalletBalance;
}
