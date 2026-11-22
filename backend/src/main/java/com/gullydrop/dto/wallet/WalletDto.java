package com.gullydrop.dto.wallet;

import com.gullydrop.entity.Wallet;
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
public class WalletDto {
    private Long id;
    private Long userId;
    private BigDecimal availableBalance;
    private BigDecimal lockedEscrowBalance;
    private Long version;
    private Instant updatedAt;

    public static WalletDto fromEntity(Wallet wallet) {
        if (wallet == null) return null;
        return WalletDto.builder()
                .id(wallet.getId())
                .userId(wallet.getUser().getId())
                .availableBalance(wallet.getAvailableBalance())
                .lockedEscrowBalance(wallet.getLockedEscrowBalance())
                .version(wallet.getVersion())
                .updatedAt(wallet.getUpdatedAt())
                .build();
    }
}
