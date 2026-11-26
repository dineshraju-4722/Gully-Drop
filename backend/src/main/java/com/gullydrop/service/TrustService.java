package com.gullydrop.service;

import com.gullydrop.dto.user.TrustStatusDto;
import com.gullydrop.entity.User;
import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.Role;
import com.gullydrop.exception.ResourceNotFoundException;
import com.gullydrop.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
public class TrustService {

    public static final BigDecimal STARTER_ORDER_LIMIT = new BigDecimal("500.00");
    public static final int UNRESTRICTED_TRIPS_THRESHOLD = 5;

    private final UserRepository userRepository;

    public TrustService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public TrustStatusDto getTrustStatus(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));

        int trips = user.getCompletedTripsCount() != null ? user.getCompletedTripsCount() : 0;
        int score = user.getTrustScore() != null ? user.getTrustScore() : 50;

        String badge = calculateBadge(trips, score);
        boolean isUnrestricted = trips >= UNRESTRICTED_TRIPS_THRESHOLD;
        BigDecimal limit = isUnrestricted ? null : STARTER_ORDER_LIMIT;
        boolean canAccept = user.hasRole(Role.COMMUTER) && user.getKycStatus() == KycStatus.VERIFIED;
        String reason = null;
        if (user.getKycStatus() != KycStatus.VERIFIED) {
            reason = "KYC verification required before accepting deliveries.";
        } else if (!isUnrestricted) {
            reason = "Starter commuters (< 5 trips) are limited to orders up to ₹500.00.";
        }

        return TrustStatusDto.builder()
                .userId(user.getId())
                .trustScore(score)
                .completedTripsCount(trips)
                .kycStatus(user.getKycStatus())
                .canAcceptOrders(canAccept)
                .badgeLevel(badge)
                .maxAllowedOrderAmount(limit)
                .isUnrestricted(isUnrestricted)
                .restrictionReason(reason)
                .build();
    }

    @Transactional
    public void recordSuccessfulDelivery(Long commuterId) {
        User commuter = userRepository.findById(commuterId)
                .orElseThrow(() -> new ResourceNotFoundException("Commuter not found: " + commuterId));

        int currentTrips = commuter.getCompletedTripsCount() != null ? commuter.getCompletedTripsCount() : 0;
        int currentScore = commuter.getTrustScore() != null ? commuter.getTrustScore() : 50;

        commuter.setCompletedTripsCount(currentTrips + 1);
        commuter.setTrustScore(Math.min(100, currentScore + 5));
        userRepository.save(commuter);
    }

    @Transactional
    public void recordCancellationPenalty(Long commuterId) {
        User commuter = userRepository.findById(commuterId)
                .orElseThrow(() -> new ResourceNotFoundException("Commuter not found: " + commuterId));

        int currentScore = commuter.getTrustScore() != null ? commuter.getTrustScore() : 50;
        commuter.setTrustScore(Math.max(0, currentScore - 10));
        userRepository.save(commuter);
    }

    public static String calculateBadge(int trips, int score) {
        if (trips >= 50 && score >= 90) {
            return "PLATINUM";
        } else if (trips >= 20 && score >= 80) {
            return "GOLD";
        } else if (trips >= 5) {
            return "SILVER";
        } else {
            return "STARTER";
        }
    }
}
