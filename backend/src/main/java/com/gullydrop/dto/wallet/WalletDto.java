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
    private BigDecimal totalBalance;
    private Long version;
    private Instant updatedAt;

    public static WalletDto fromEntity(Wallet wallet) {
        if (wallet == null) return null;
        BigDecimal avail = wallet.getAvailableBalance() != null ? wallet.getAvailableBalance() : BigDecimal.ZERO;
        BigDecimal locked = wallet.getLockedEscrowBalance() != null ? wallet.getLockedEscrowBalance() : BigDecimal.ZERO;
        return WalletDto.builder()
                .id(wallet.getId())
                .userId(wallet.getUser().getId())
                .availableBalance(avail)
                .lockedEscrowBalance(locked)
                .totalBalance(avail.add(locked))
                .version(wallet.getVersion())
                .updatedAt(wallet.getUpdatedAt())
                .build();
    }
}
