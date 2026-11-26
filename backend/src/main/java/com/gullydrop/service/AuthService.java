package com.gullydrop.service;

import com.gullydrop.dto.auth.AuthResponse;
import com.gullydrop.dto.auth.LoginRequest;
import com.gullydrop.dto.auth.RegisterRequest;
import com.gullydrop.dto.user.UserDto;
import com.gullydrop.entity.User;
import com.gullydrop.entity.Wallet;
import com.gullydrop.entity.WalletLedger;
import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.Role;
import com.gullydrop.enums.TransactionType;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.exception.ResourceNotFoundException;
import com.gullydrop.repository.UserRepository;
import com.gullydrop.repository.WalletLedgerRepository;
import com.gullydrop.repository.WalletRepository;
import com.gullydrop.security.JwtTokenProvider;
import com.gullydrop.security.UserPrincipal;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Set;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final WalletRepository walletRepository;
    private final WalletLedgerRepository walletLedgerRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final AuthenticationManager authenticationManager;

    public AuthService(UserRepository userRepository,
                       WalletRepository walletRepository,
                       WalletLedgerRepository walletLedgerRepository,
                       PasswordEncoder passwordEncoder,
                       JwtTokenProvider jwtTokenProvider,
                       AuthenticationManager authenticationManager) {
        this.userRepository = userRepository;
        this.walletRepository = walletRepository;
        this.walletLedgerRepository = walletLedgerRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.authenticationManager = authenticationManager;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail().toLowerCase().trim())) {
            throw new BadRequestException("Email is already registered: " + request.getEmail());
        }

        Set<Role> roles = request.getRoles();
        if (roles == null || roles.isEmpty()) {
            roles = Set.of(Role.BUYER);
        } else {
            roles = roles.stream()
                    .filter(r -> r != Role.ADMIN)
                    .collect(java.util.stream.Collectors.toSet());
            if (roles.isEmpty()) {
                roles = Set.of(Role.BUYER);
            }
        }

        User user = User.builder()
                .fullName(request.getFullName().trim())
                .email(request.getEmail().toLowerCase().trim())
                .phone(request.getPhone().trim())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .kycStatus(KycStatus.UNVERIFIED)
                .trustScore(50)
                .completedTripsCount(0)
                .build();
        user.setRoleSet(roles);
        user = userRepository.save(user);

        // Auto-initialize demo wallet with ₹1,000
        Wallet wallet = Wallet.builder()
                .user(user)
                .availableBalance(new BigDecimal("1000.00"))
                .lockedEscrowBalance(BigDecimal.ZERO)
                .build();
        wallet = walletRepository.save(wallet);

        // Record initial top-up ledger transaction
        WalletLedger ledger = WalletLedger.builder()
                .wallet(wallet)
                .amount(new BigDecimal("1000.00"))
                .transactionType(TransactionType.TOP_UP)
                .referenceNote("Demo welcome bonus top-up")
                .build();
        walletLedgerRepository.save(ledger);

        UserPrincipal principal = UserPrincipal.create(user);
        String token = jwtTokenProvider.generateToken(principal);

        return AuthResponse.builder()
                .token(token)
                .type("Bearer")
                .user(UserDto.fromEntity(user))
                .build();
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail().toLowerCase().trim(),
                        request.getPassword()
                )
        );

        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        String token = jwtTokenProvider.generateToken(principal);

        return AuthResponse.builder()
                .token(token)
                .type("Bearer")
                .user(UserDto.fromEntity(user))
                .build();
    }

    @Transactional(readOnly = true)
    public UserDto getCurrentUser(String email) {
        User user = userRepository.findByEmail(email.toLowerCase().trim())
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));
        return UserDto.fromEntity(user);
    }
}
