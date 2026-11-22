package com.gullydrop.service;

import com.gullydrop.dto.wallet.WalletDto;
import com.gullydrop.dto.wallet.WalletLedgerDto;
import com.gullydrop.entity.Order;
import com.gullydrop.entity.User;
import com.gullydrop.entity.Wallet;
import com.gullydrop.entity.WalletLedger;
import com.gullydrop.enums.TransactionType;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.exception.ResourceNotFoundException;
import com.gullydrop.repository.UserRepository;
import com.gullydrop.repository.WalletLedgerRepository;
import com.gullydrop.repository.WalletRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class WalletService {

    private final WalletRepository walletRepository;
    private final WalletLedgerRepository walletLedgerRepository;
    private final UserRepository userRepository;

    public WalletService(WalletRepository walletRepository,
                         WalletLedgerRepository walletLedgerRepository,
                         UserRepository userRepository) {
        this.walletRepository = walletRepository;
        this.walletLedgerRepository = walletLedgerRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Wallet getOrCreateWalletEntity(Long userId) {
        return walletRepository.findByUserId(userId).orElseGet(() -> {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
            Wallet newWallet = Wallet.builder()
                    .user(user)
                    .availableBalance(new BigDecimal("1000.00"))
                    .lockedEscrowBalance(BigDecimal.ZERO)
                    .build();
            newWallet = walletRepository.save(newWallet);

            WalletLedger initLedger = WalletLedger.builder()
                    .wallet(newWallet)
                    .amount(new BigDecimal("1000.00"))
                    .transactionType(TransactionType.TOP_UP)
                    .referenceNote("Demo initial wallet balance")
                    .build();
            walletLedgerRepository.save(initLedger);
            return newWallet;
        });
    }

    @Transactional(readOnly = true)
    public WalletDto getWallet(Long userId) {
        Wallet wallet = getOrCreateWalletEntity(userId);
        return WalletDto.fromEntity(wallet);
    }

    @Transactional(isolation = Isolation.REPEATABLE_READ)
    public WalletDto topUp(Long userId, BigDecimal amount) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Top-up amount must be strictly positive");
        }

        Wallet wallet = getOrCreateWalletEntity(userId);
        wallet.setAvailableBalance(wallet.getAvailableBalance().add(amount));
        wallet = walletRepository.save(wallet);

        WalletLedger ledger = WalletLedger.builder()
                .wallet(wallet)
                .amount(amount)
                .transactionType(TransactionType.TOP_UP)
                .referenceNote("User demo wallet top-up")
                .build();
        walletLedgerRepository.save(ledger);

        return WalletDto.fromEntity(wallet);
    }

    @Transactional(readOnly = true)
    public List<WalletLedgerDto> getLedgerHistory(Long userId) {
        Wallet wallet = getOrCreateWalletEntity(userId);
        return walletLedgerRepository.findByWalletIdOrderByCreatedAtDesc(wallet.getId())
                .stream()
                .map(WalletLedgerDto::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(isolation = Isolation.REPEATABLE_READ)
    public void lockEscrow(Long buyerUserId, Order order, BigDecimal totalAmount) {
        if (totalAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Escrow lock amount must be positive");
        }

        Wallet buyerWallet = getOrCreateWalletEntity(buyerUserId);
        if (buyerWallet.getAvailableBalance().compareTo(totalAmount) < 0) {
            throw new BadRequestException(String.format(
                    "Insufficient funds. Required: ₹%s, Available: ₹%s. Please top up your wallet.",
                    totalAmount, buyerWallet.getAvailableBalance()
            ));
        }

        buyerWallet.setAvailableBalance(buyerWallet.getAvailableBalance().subtract(totalAmount));
        buyerWallet.setLockedEscrowBalance(buyerWallet.getLockedEscrowBalance().add(totalAmount));
        walletRepository.save(buyerWallet);

        WalletLedger ledger = WalletLedger.builder()
                .wallet(buyerWallet)
                .order(order)
                .amount(totalAmount.negate())
                .transactionType(TransactionType.ESCROW_LOCK)
                .referenceNote("Escrow lock for Order #" + order.getId())
                .build();
        walletLedgerRepository.save(ledger);
    }

    @Transactional(isolation = Isolation.REPEATABLE_READ)
    public void releaseEscrow(Long buyerUserId, Long sellerUserId, Long commuterUserId, Order order, BigDecimal itemAmount, BigDecimal deliveryFee) {
        BigDecimal totalEscrow = itemAmount.add(deliveryFee);
        Wallet buyerWallet = getOrCreateWalletEntity(buyerUserId);

        if (buyerWallet.getLockedEscrowBalance().compareTo(totalEscrow) < 0) {
            throw new BadRequestException("Locked escrow balance is insufficient for settlement");
        }

        // Deduct from buyer escrow
        buyerWallet.setLockedEscrowBalance(buyerWallet.getLockedEscrowBalance().subtract(totalEscrow));
        walletRepository.save(buyerWallet);

        // Credit seller item amount
        Wallet sellerWallet = getOrCreateWalletEntity(sellerUserId);
        sellerWallet.setAvailableBalance(sellerWallet.getAvailableBalance().add(itemAmount));
        walletRepository.save(sellerWallet);

        WalletLedger sellerLedger = WalletLedger.builder()
                .wallet(sellerWallet)
                .order(order)
                .amount(itemAmount)
                .transactionType(TransactionType.SELLER_PAYOUT)
                .referenceNote("Seller payout for Order #" + order.getId())
                .build();
        walletLedgerRepository.save(sellerLedger);

        // Credit commuter delivery fee (if commuter assigned)
        if (commuterUserId != null && deliveryFee.compareTo(BigDecimal.ZERO) > 0) {
            Wallet commuterWallet = getOrCreateWalletEntity(commuterUserId);
            commuterWallet.setAvailableBalance(commuterWallet.getAvailableBalance().add(deliveryFee));
            walletRepository.save(commuterWallet);

            WalletLedger commuterLedger = WalletLedger.builder()
                    .wallet(commuterWallet)
                    .order(order)
                    .amount(deliveryFee)
                    .transactionType(TransactionType.COMMUTER_PAYOUT)
                    .referenceNote("Commuter delivery payout for Order #" + order.getId())
                    .build();
            walletLedgerRepository.save(commuterLedger);
        }
    }

    @Transactional(isolation = Isolation.REPEATABLE_READ)
    public void refundEscrow(Long buyerUserId, Order order, BigDecimal refundAmount) {
        if (refundAmount.compareTo(BigDecimal.ZERO) <= 0) {
            return;
        }

        Wallet buyerWallet = getOrCreateWalletEntity(buyerUserId);
        if (buyerWallet.getLockedEscrowBalance().compareTo(refundAmount) < 0) {
            throw new BadRequestException("Locked escrow balance is insufficient for refund");
        }

        buyerWallet.setLockedEscrowBalance(buyerWallet.getLockedEscrowBalance().subtract(refundAmount));
        buyerWallet.setAvailableBalance(buyerWallet.getAvailableBalance().add(refundAmount));
        walletRepository.save(buyerWallet);

        WalletLedger ledger = WalletLedger.builder()
                .wallet(buyerWallet)
                .order(order)
                .amount(refundAmount)
                .transactionType(TransactionType.REFUND)
                .referenceNote("Refund for Order #" + order.getId())
                .build();
        walletLedgerRepository.save(ledger);
    }
}
