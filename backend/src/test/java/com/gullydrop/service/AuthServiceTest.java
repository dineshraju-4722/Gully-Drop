package com.gullydrop.service;

import com.gullydrop.dto.auth.AuthResponse;
import com.gullydrop.dto.auth.LoginRequest;
import com.gullydrop.dto.auth.RegisterRequest;
import com.gullydrop.entity.Wallet;
import com.gullydrop.enums.Role;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.repository.UserRepository;
import com.gullydrop.repository.WalletRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.BadCredentialsException;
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
class AuthServiceTest {

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private WalletRepository walletRepository;

    @Test
    @DisplayName("Should successfully register a new user, create a wallet with ₹1,000, and return valid JWT")
    void testRegisterSuccess() {
        RegisterRequest request = RegisterRequest.builder()
                .fullName("Anita Roy")
                .email("anita.roy@test.com")
                .phone("+919988776655")
                .password("Password123!")
                .roles(Set.of(Role.BUYER, Role.SELLER))
                .build();

        AuthResponse response = authService.register(request);

        assertNotNull(response);
        assertNotNull(response.getToken());
        assertEquals("Bearer", response.getType());
        assertEquals("anita.roy@test.com", response.getUser().getEmail());
        assertTrue(response.getUser().getRoles().contains(Role.BUYER));
        assertTrue(response.getUser().getRoles().contains(Role.SELLER));

        // Verify wallet auto-creation
        Wallet wallet = walletRepository.findByUserId(response.getUser().getId()).orElse(null);
        assertNotNull(wallet);
        assertEquals(0, new BigDecimal("1000.00").compareTo(wallet.getAvailableBalance()));
    }

    @Test
    @DisplayName("Should fail registration when email is already registered")
    void testRegisterDuplicateEmail() {
        RegisterRequest request = RegisterRequest.builder()
                .fullName("Sunil Kumar")
                .email("sunil@test.com")
                .phone("+919988776656")
                .password("Password123!")
                .build();

        authService.register(request);

        RegisterRequest duplicateRequest = RegisterRequest.builder()
                .fullName("Sunil Duplicate")
                .email("sunil@test.com")
                .phone("+919988776657")
                .password("AnotherPassword123!")
                .build();

        assertThrows(BadRequestException.class, () -> authService.register(duplicateRequest));
    }

    @Test
    @DisplayName("Should login successfully with valid credentials and return JWT")
    void testLoginSuccess() {
        RegisterRequest registerReq = RegisterRequest.builder()
                .fullName("Deepak Verma")
                .email("deepak@test.com")
                .phone("+919988776658")
                .password("MySecretPass99")
                .roles(Set.of(Role.COMMUTER))
                .build();

        authService.register(registerReq);

        LoginRequest loginReq = LoginRequest.builder()
                .email("deepak@test.com")
                .password("MySecretPass99")
                .build();

        AuthResponse loginResponse = authService.login(loginReq);
        assertNotNull(loginResponse);
        assertNotNull(loginResponse.getToken());
        assertEquals("deepak@test.com", loginResponse.getUser().getEmail());
    }

    @Test
    @DisplayName("Should reject login with incorrect password")
    void testLoginBadCredentials() {
        RegisterRequest registerReq = RegisterRequest.builder()
                .fullName("Kavita Rao")
                .email("kavita@test.com")
                .phone("+919988776659")
                .password("CorrectPassword123")
                .build();

        authService.register(registerReq);

        LoginRequest badLogin = LoginRequest.builder()
                .email("kavita@test.com")
                .password("WrongPassword")
                .build();

        assertThrows(BadCredentialsException.class, () -> authService.login(badLogin));
    }
}
