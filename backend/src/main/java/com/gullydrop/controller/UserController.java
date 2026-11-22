package com.gullydrop.controller;

import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.dto.user.AddRoleRequest;
import com.gullydrop.dto.user.KycSubmitRequest;
import com.gullydrop.dto.user.UserDto;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/kyc/submit")
    public ResponseEntity<ApiResponse<UserDto>> submitKyc(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody KycSubmitRequest request) {
        UserDto updated = userService.submitKyc(principal.getId(), request.getDocUrl());
        return ResponseEntity.ok(ApiResponse.success(updated, "KYC documents submitted successfully"));
    }

    @PostMapping("/kyc/verify-demo")
    public ResponseEntity<ApiResponse<UserDto>> verifyKycDemo(
            @AuthenticationPrincipal UserPrincipal principal) {
        UserDto updated = userService.verifyKycDemo(principal.getId());
        return ResponseEntity.ok(ApiResponse.success(updated, "KYC verified in demo mode"));
    }

    @PostMapping("/roles/add")
    public ResponseEntity<ApiResponse<UserDto>> addRole(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AddRoleRequest request) {
        UserDto updated = userService.addRole(principal.getId(), request.getRole());
        return ResponseEntity.ok(ApiResponse.success(updated, "Role " + request.getRole() + " added successfully"));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserDto>> getUserProfile(@PathVariable Long id) {
        UserDto user = userService.getUserProfile(id);
        return ResponseEntity.ok(ApiResponse.success(user, "User profile retrieved"));
    }
}
