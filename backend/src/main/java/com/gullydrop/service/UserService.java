package com.gullydrop.service;

import com.gullydrop.dto.user.UserDto;
import com.gullydrop.entity.User;
import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.Role;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.exception.ResourceNotFoundException;
import com.gullydrop.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Set;

@Service
public class UserService {

    public static final BigDecimal MAX_STARTER_ORDER_AMOUNT = new BigDecimal("500.00");
    public static final int MIN_TRIPS_FOR_UNRESTRICTED_ORDERS = 5;

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional
    public UserDto submitKyc(Long userId, String docUrl) {
        User user = getUserOrThrow(userId);
        user.setKycDocUrl(docUrl.trim());
        user.setKycStatus(KycStatus.PENDING);
        user = userRepository.save(user);
        return UserDto.fromEntity(user);
    }

    @Transactional
    public UserDto verifyKycDemo(Long userId) {
        User user = getUserOrThrow(userId);
        user.setKycStatus(KycStatus.VERIFIED);
        user = userRepository.save(user);
        return UserDto.fromEntity(user);
    }

    @Transactional
    public UserDto addRole(Long userId, Role role) {
        if (role == null || role == Role.ADMIN) {
            throw new BadRequestException("Cannot self-assign role: " + role);
        }
        User user = getUserOrThrow(userId);
        Set<Role> roles = user.getRoleSet();
        roles.add(role);
        user.setRoleSet(roles);
        user = userRepository.save(user);
        return UserDto.fromEntity(user);
    }

    @Transactional(readOnly = true)
    public UserDto getUserProfile(Long userId) {
        User user = getUserOrThrow(userId);
        return UserDto.fromEntity(user);
    }

    @Transactional(readOnly = true)
    public UserDto getPublicUserProfile(Long userId) {
        User user = getUserOrThrow(userId);
        return UserDto.fromPublicEntity(user);
    }

    @Transactional(readOnly = true)
    public boolean canCommuterAcceptOrder(User commuter, BigDecimal orderAmount) {
        if (commuter == null) {
            return false;
        }

        // Must possess COMMUTER role
        if (!commuter.hasRole(Role.COMMUTER)) {
            return false;
        }

        // Must be KYC verified
        if (commuter.getKycStatus() != KycStatus.VERIFIED) {
            return false;
        }

        // Commuters with fewer than 5 completed trips cannot accept orders exceeding ₹500
        if (commuter.getCompletedTripsCount() < MIN_TRIPS_FOR_UNRESTRICTED_ORDERS) {
            if (orderAmount != null && orderAmount.compareTo(MAX_STARTER_ORDER_AMOUNT) > 0) {
                return false;
            }
        }

        return true;
    }

    public void validateCommuterEligibility(User commuter, BigDecimal orderAmount) {
        if (!commuter.hasRole(Role.COMMUTER)) {
            throw new BadRequestException("User does not have COMMUTER role");
        }
        if (commuter.getKycStatus() != KycStatus.VERIFIED) {
            throw new BadRequestException("Commuter must be KYC VERIFIED to accept deliveries");
        }
        if (commuter.getCompletedTripsCount() < MIN_TRIPS_FOR_UNRESTRICTED_ORDERS) {
            if (orderAmount != null && orderAmount.compareTo(MAX_STARTER_ORDER_AMOUNT) > 0) {
                throw new BadRequestException("Commuters with fewer than 5 completed trips cannot accept orders exceeding ₹" + MAX_STARTER_ORDER_AMOUNT);
            }
        }
    }

    private User getUserOrThrow(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
    }
}
