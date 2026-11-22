package com.gullydrop.service;

import com.gullydrop.dto.user.TrustStatusDto;
import com.gullydrop.entity.User;
import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.Role;
import com.gullydrop.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:postgresql://localhost:5433/gullydrop",
    "spring.datasource.username=gullydrop",
    "spring.datasource.password=gullydrop_secret",
    "spring.jpa.hibernate.ddl-auto=validate",
    "spring.flyway.enabled=false"
})
@Transactional
class TrustServiceTest {

    @Autowired
    private TrustService trustService;

    @Autowired
    private UserRepository userRepository;

    private User createCommuter(int trips, int score) {
        User user = User.builder()
                .fullName("Commuter Test")
                .email("commuter." + System.nanoTime() + "@test.com")
                .phone("+919700000000")
                .passwordHash("hash")
                .kycStatus(KycStatus.VERIFIED)
                .trustScore(score)
                .completedTripsCount(trips)
                .build();
        user.setRoleSet(Set.of(Role.COMMUTER));
        return userRepository.save(user);
    }

    @Test
    @DisplayName("Should accurately report starter badge and ₹500 limit for beginner commuters (<5 trips)")
    void testStarterTrustStatus() {
        User beginner = createCommuter(2, 55);
        TrustStatusDto status = trustService.getTrustStatus(beginner.getId());

        assertEquals("STARTER", status.getBadgeLevel());
        assertFalse(status.isUnrestricted());
        assertEquals(0, new BigDecimal("500.00").compareTo(status.getMaxAllowedOrderAmount()));
        assertEquals(2, status.getCompletedTripsCount());
        assertEquals(55, status.getTrustScore());
    }

    @Test
    @DisplayName("Should unlock unrestricted orders and upgrade badge to SILVER once 5 trips completed")
    void testSilverTrustStatus() {
        User silver = createCommuter(5, 75);
        TrustStatusDto status = trustService.getTrustStatus(silver.getId());

        assertEquals("SILVER", status.getBadgeLevel());
        assertTrue(status.isUnrestricted());
        assertNull(status.getMaxAllowedOrderAmount());
    }

    @Test
    @DisplayName("Should increment trip count and trust score upon successful delivery")
    void testRecordSuccessfulDelivery() {
        User commuter = createCommuter(4, 60);

        trustService.recordSuccessfulDelivery(commuter.getId());

        TrustStatusDto updated = trustService.getTrustStatus(commuter.getId());
        assertEquals(5, updated.getCompletedTripsCount());
        assertEquals(65, updated.getTrustScore());
        assertEquals("SILVER", updated.getBadgeLevel());
        assertTrue(updated.isUnrestricted());
    }

    @Test
    @DisplayName("Should penalize trust score on cancellation without dropping below 0")
    void testRecordCancellationPenalty() {
        User commuter = createCommuter(3, 15);

        trustService.recordCancellationPenalty(commuter.getId());

        TrustStatusDto updated = trustService.getTrustStatus(commuter.getId());
        assertEquals(5, updated.getTrustScore());

        // Second penalty: 5 - 10 = 0 (bounded at 0)
        trustService.recordCancellationPenalty(commuter.getId());
        TrustStatusDto minStatus = trustService.getTrustStatus(commuter.getId());
        assertEquals(0, minStatus.getTrustScore());
    }

    @Test
    @DisplayName("Should calculate badge levels correctly across all tiers")
    void testBadgeLevels() {
        assertEquals("STARTER", TrustService.calculateBadge(4, 70));
        assertEquals("SILVER", TrustService.calculateBadge(5, 70));
        assertEquals("SILVER", TrustService.calculateBadge(19, 85));
        assertEquals("GOLD", TrustService.calculateBadge(20, 80));
        assertEquals("GOLD", TrustService.calculateBadge(49, 95));
        assertEquals("PLATINUM", TrustService.calculateBadge(50, 90));
    }
}
