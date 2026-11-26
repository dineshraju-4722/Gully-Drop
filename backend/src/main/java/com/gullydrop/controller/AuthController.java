package com.gullydrop.controller;

import com.gullydrop.dto.auth.AuthResponse;
import com.gullydrop.dto.auth.ForgotPasswordRequest;
import com.gullydrop.dto.auth.LoginRequest;
import com.gullydrop.dto.auth.RegisterRequest;
import com.gullydrop.dto.auth.ResetPasswordRequest;
import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.dto.user.UserDto;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.AccountManagementService;
import com.gullydrop.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final AccountManagementService accountService;

    public AuthController(AuthService authService, AccountManagementService accountService) {
        this.authService = authService;
        this.accountService = accountService;
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(response, "User registered successfully"));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.success(response, "Login successful"));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserDto>> getCurrentUser(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(ApiResponse.error("Not authenticated"));
        }
        UserDto user = authService.getCurrentUser(principal.getUsername());
        return ResponseEntity.ok(ApiResponse.success(user, "Current user retrieved"));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<Map<String, String>>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        Map<String, String> res = accountService.requestPasswordReset(request);
        return ResponseEntity.ok(ApiResponse.success(
                res,
                "If an account exists for that email, a password reset token was generated. Automated email dispatch requires SMTP configuration."));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        accountService.resetPassword(request);
        return ResponseEntity.ok(ApiResponse.success(null, "Password has been reset successfully. You can now sign in."));
    }
}
