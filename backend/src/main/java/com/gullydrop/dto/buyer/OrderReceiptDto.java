package com.gullydrop.dto.buyer;

import com.gullydrop.dto.wallet.WalletLedgerDto;
import com.gullydrop.enums.OrderStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderReceiptDto {
    private String receiptNumber;
    private Long orderId;
    private String orderGroupId;
    private OrderStatus status;
    private String buyerName;
    private String sellerName;
    private String commuterName;
    private String productTitle;
    private Integer quantity;
    private BigDecimal itemAmount;
    private BigDecimal deliveryFee;
    private BigDecimal totalAmount;
    private String pickupAddress;
    private String dropAddress;
    private Instant createdAt;
    private Instant updatedAt;
    private String cancellationReason;
    private Boolean refundRequested;
    private String refundReason;
    private List<WalletLedgerDto> ledgerEntries;
}
