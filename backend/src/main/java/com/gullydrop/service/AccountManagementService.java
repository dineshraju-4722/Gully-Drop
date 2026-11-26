package com.gullydrop.service;

import com.gullydrop.dto.auth.ForgotPasswordRequest;
import com.gullydrop.dto.auth.ResetPasswordRequest;
import com.gullydrop.dto.user.ChangePasswordRequest;
import com.gullydrop.dto.user.UpdateProfileRequest;
import com.gullydrop.dto.user.UserDto;
import com.gullydrop.entity.PasswordResetToken;
import com.gullydrop.entity.User;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.exception.ResourceNotFoundException;
import com.gullydrop.repository.PasswordResetTokenRepository;
import com.gullydrop.repository.UserRepository;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class AccountManagementService {

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final Environment environment;

    public AccountManagementService(UserRepository userRepository,
                                    PasswordResetTokenRepository tokenRepository,
                                    PasswordEncoder passwordEncoder,
                                    Environment environment) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.environment = environment;
    }

    @Transactional
    public UserDto updateProfile(Long userId, UpdateProfileRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        user.setFullName(request.getFullName().trim());
        user.setPhone(request.getPhone().trim());
        user.setBio(request.getBio() != null ? request.getBio().trim() : null);
        if (request.getAvatarUrl() != null) {
            user.setAvatarUrl(request.getAvatarUrl().isBlank() ? null : request.getAvatarUrl().trim());
        }
        return UserDto.fromEntity(userRepository.save(user));
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    @Transactional
    public Map<String, String> requestPasswordReset(ForgotPasswordRequest request) {
        String email = request.getEmail().toLowerCase().trim();
        User user = userRepository.findByEmail(email).orElse(null);

        Map<String, String> response = new LinkedHashMap<>();
        response.put("status", "ACCEPTED");
        response.put("deliveryMode", "LOCAL_TOKEN_SMTP_NOT_CONFIGURED");

        if (user != null) {
            String rawToken = "GD-RST-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase();
            tokenRepository.save(PasswordResetToken.builder()
                    .user(user)
                    .token(rawToken)
                    .expiresAt(Instant.now().plus(30, ChronoUnit.MINUTES))
                    .used(false)
                    .build());

            boolean isProd = environment != null && environment.acceptsProfiles(Profiles.of("prod", "production"));
            if (!isProd) {
                response.put("demoResetToken", rawToken);
            }
        }
        return response;
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        PasswordResetToken resetToken = tokenRepository.findByToken(request.getToken().trim())
                .orElseThrow(() -> new BadRequestException("Invalid password reset token."));

        if (Boolean.TRUE.equals(resetToken.getUsed())) {
            throw new BadRequestException("This password reset token has already been used.");
        }
        if (resetToken.getExpiresAt().isBefore(Instant.now())) {
            throw new BadRequestException("Password reset token has expired.");
        }

        User user = resetToken.getUser();
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        resetToken.setUsed(true);
        tokenRepository.save(resetToken);
    }
}
