package com.gullydrop.service;

import com.gullydrop.dto.user.UserDto;
import com.gullydrop.entity.User;
import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.Role;
import com.gullydrop.exception.BadRequestException;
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
class UserServiceTest {

    @Autowired
    private UserService userService;

    @Autowired
    private UserRepository userRepository;

    @Test
    @DisplayName("Should submit KYC and transition status to PENDING")
    void testSubmitKyc() {
        User user = User.builder()
                .fullName("Rajesh Patel")
                .email("rajesh@test.com")
                .phone("+919876500001")
                .passwordHash("hash")
                .build();
        user.setRoleSet(Set.of(Role.COMMUTER));
        user = userRepository.save(user);

        UserDto result = userService.submitKyc(user.getId(), "https://storage.gullydrop.local/kyc/doc123.jpg");
        assertEquals(KycStatus.PENDING, result.getKycStatus());
        assertEquals("https://storage.gullydrop.local/kyc/doc123.jpg", result.getKycDocUrl());
    }

    @Test
    @DisplayName("Should verify KYC in demo mode and transition status to VERIFIED")
    void testVerifyKycDemo() {
        User user = User.builder()
                .fullName("Suresh G")
                .email("suresh@test.com")
                .phone("+919876500002")
                .passwordHash("hash")
                .kycStatus(KycStatus.PENDING)
                .build();
        user.setRoleSet(Set.of(Role.COMMUTER));
        user = userRepository.save(user);

        UserDto result = userService.verifyKycDemo(user.getId());
        assertEquals(KycStatus.VERIFIED, result.getKycStatus());
    }

    @Test
    @DisplayName("Should add new role to user without losing existing roles")
    void testAddRole() {
        User user = User.builder()
                .fullName("Meena Kumari")
                .email("meena@test.com")
                .phone("+919876500003")
                .passwordHash("hash")
                .build();
        user.setRoleSet(Set.of(Role.BUYER));
        user = userRepository.save(user);

        UserDto result = userService.addRole(user.getId(), Role.SELLER);
        assertTrue(result.getRoles().contains(Role.BUYER));
        assertTrue(result.getRoles().contains(Role.SELLER));
    }

    @Test
    @DisplayName("Should enforce commuter trust and KYC rules for order acceptance")
    void testCommuterEligibilityRules() {
        // 1. Unverified commuter
        User unverifiedCommuter = User.builder()
                .fullName("Unverified Commuter")
                .email("unverified@test.com")
                .phone("+919876500004")
                .passwordHash("hash")
                .kycStatus(KycStatus.UNVERIFIED)
                .completedTripsCount(0)
                .build();
        unverifiedCommuter.setRoleSet(Set.of(Role.COMMUTER));
        assertFalse(userService.canCommuterAcceptOrder(unverifiedCommuter, new BigDecimal("200.00")));
        assertThrows(BadRequestException.class,
                () -> userService.validateCommuterEligibility(unverifiedCommuter, new BigDecimal("200.00")));

        // 2. Verified commuter with fewer than 5 trips cannot accept > ₹500 order
        User starterCommuter = User.builder()
                .fullName("Starter Commuter")
                .email("starter@test.com")
                .phone("+919876500005")
                .passwordHash("hash")
                .kycStatus(KycStatus.VERIFIED)
                .completedTripsCount(2)
                .build();
        starterCommuter.setRoleSet(Set.of(Role.COMMUTER));
        assertFalse(userService.canCommuterAcceptOrder(starterCommuter, new BigDecimal("600.00")));
        assertThrows(BadRequestException.class,
                () -> userService.validateCommuterEligibility(starterCommuter, new BigDecimal("600.00")));

        // 3. Verified commuter with fewer than 5 trips CAN accept <= ₹500 order
        assertTrue(userService.canCommuterAcceptOrder(starterCommuter, new BigDecimal("450.00")));
        assertDoesNotThrow(() -> userService.validateCommuterEligibility(starterCommuter, new BigDecimal("450.00")));

        // 4. Verified commuter with 5 or more trips CAN accept > ₹500 order
        User experiencedCommuter = User.builder()
                .fullName("Experienced Commuter")
                .email("exp@test.com")
                .phone("+919876500006")
                .passwordHash("hash")
                .kycStatus(KycStatus.VERIFIED)
                .completedTripsCount(10)
                .build();
        experiencedCommuter.setRoleSet(Set.of(Role.COMMUTER));
        assertTrue(userService.canCommuterAcceptOrder(experiencedCommuter, new BigDecimal("1500.00")));
        assertDoesNotThrow(() -> userService.validateCommuterEligibility(experiencedCommuter, new BigDecimal("1500.00")));
    }
}
