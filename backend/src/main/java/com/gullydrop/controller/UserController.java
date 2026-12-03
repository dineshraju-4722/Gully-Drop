package com.gullydrop.controller;

import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.dto.user.AddRoleRequest;
import com.gullydrop.dto.user.ChangePasswordRequest;
import com.gullydrop.dto.user.KycSubmitRequest;
import com.gullydrop.dto.user.TrustStatusDto;
import com.gullydrop.dto.user.UpdateProfileRequest;
import com.gullydrop.dto.user.UserDto;
import com.gullydrop.enums.Role;
import com.gullydrop.exception.UnauthorizedException;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.AccountManagementService;
import com.gullydrop.service.TrustService;
import com.gullydrop.service.UserService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final TrustService trustService;
    private final AccountManagementService accountService;
    private Environment environment;

    public UserController(UserService userService, TrustService trustService, AccountManagementService accountService) {
        this.userService = userService;
        this.trustService = trustService;
        this.accountService = accountService;
    }

    @Autowired(required = false)
    public void setEnvironment(Environment environment) {
        this.environment = environment;
    }

    @PostMapping({ "/kyc/submit", "/kyc" })
    public ResponseEntity<ApiResponse<UserDto>> submitKyc(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody KycSubmitRequest request) {
        UserDto updated = userService.submitKyc(principal.getId(), request.getDocUrl());
        return ResponseEntity.ok(ApiResponse.success(updated, "KYC documents submitted successfully"));
    }

    @PostMapping({ "/kyc/verify-demo", "/demo/verify-kyc/{userId}" })
    public ResponseEntity<ApiResponse<UserDto>> verifyKycDemo(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable(required = false) Long userId) {
        if (environment != null && environment.acceptsProfiles(Profiles.of("prod", "production"))) {
            throw new UnauthorizedException("Demo KYC bypass is disabled in production; use Admin review queue.");
        }
        if (userId != null && !userId.equals(principal.getId()) && !principal.getRoles().contains(Role.ADMIN)) {
            throw new UnauthorizedException("You can only demo-verify your own account.");
        }
        Long targetId = (userId != null) ? userId : principal.getId();
        UserDto updated = userService.verifyKycDemo(targetId);
        return ResponseEntity.ok(ApiResponse.success(updated, "KYC verified in demo mode"));
    }

    @PostMapping({ "/roles/add", "/roles" })
    public ResponseEntity<ApiResponse<UserDto>> addRole(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AddRoleRequest request) {
        UserDto updated = userService.addRole(principal.getId(), request.getRole());
        return ResponseEntity.ok(ApiResponse.success(updated, "Role " + request.getRole() + " added successfully"));
    }

    @GetMapping("/trust")
    public ResponseEntity<ApiResponse<TrustStatusDto>> getMyTrustStatus(
            @AuthenticationPrincipal UserPrincipal principal) {
        TrustStatusDto trust = trustService.getTrustStatus(principal.getId());
        return ResponseEntity.ok(ApiResponse.success(trust, "Trust status retrieved"));
    }

    @GetMapping("/{id}/trust")
    public ResponseEntity<ApiResponse<TrustStatusDto>> getUserTrustStatus(@PathVariable Long id) {
        TrustStatusDto trust = trustService.getTrustStatus(id);
        return ResponseEntity.ok(ApiResponse.success(trust, "User trust status retrieved"));
    }

    @GetMapping({ "/me", "/profile" })
    public ResponseEntity<ApiResponse<UserDto>> getMyProfile(@AuthenticationPrincipal UserPrincipal principal) {
        UserDto user = userService.getUserProfile(principal.getId());
        return ResponseEntity.ok(ApiResponse.success(user, "User profile retrieved"));
    }

    @PutMapping({ "/me", "/profile" })
    public ResponseEntity<ApiResponse<UserDto>> updateMyProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateProfileRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                accountService.updateProfile(principal.getId(), request),
                "Profile updated successfully"));
    }

    @PostMapping("/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ChangePasswordRequest request) {
        accountService.changePassword(principal.getId(), request);
        return ResponseEntity.ok(ApiResponse.success(null, "Password changed successfully"));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserDto>> getUserProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        boolean isOwnerOrAdmin = principal != null
                && (principal.getId().equals(id) || principal.getRoles().contains(com.gullydrop.enums.Role.ADMIN));
        UserDto user = isOwnerOrAdmin ? userService.getUserProfile(id) : userService.getPublicUserProfile(id);
        return ResponseEntity.ok(ApiResponse.success(user, "User profile retrieved"));
    }
}
