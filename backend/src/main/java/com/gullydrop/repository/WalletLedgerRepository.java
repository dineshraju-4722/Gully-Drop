package com.gullydrop.repository;

import com.gullydrop.entity.WalletLedger;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WalletLedgerRepository extends JpaRepository<WalletLedger, Long> {
    List<WalletLedger> findByWalletIdOrderByCreatedAtDesc(Long walletId);
    List<WalletLedger> findByOrderId(Long orderId);
}
