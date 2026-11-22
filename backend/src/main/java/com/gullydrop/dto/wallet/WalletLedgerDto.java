package com.gullydrop.dto.wallet;

import com.gullydrop.entity.WalletLedger;
import com.gullydrop.enums.TransactionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WalletLedgerDto {
    private Long id;
    private Long walletId;
    private Long orderId;
    private BigDecimal amount;
    private TransactionType transactionType;
    private String referenceNote;
    private Instant createdAt;

    public static WalletLedgerDto fromEntity(WalletLedger ledger) {
        if (ledger == null) return null;
        return WalletLedgerDto.builder()
                .id(ledger.getId())
                .walletId(ledger.getWallet().getId())
                .orderId(ledger.getOrder() != null ? ledger.getOrder().getId() : null)
                .amount(ledger.getAmount())
                .transactionType(ledger.getTransactionType())
                .referenceNote(ledger.getReferenceNote())
                .createdAt(ledger.getCreatedAt())
                .build();
    }
}
