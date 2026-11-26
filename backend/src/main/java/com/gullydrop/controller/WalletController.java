package com.gullydrop.controller;

import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.dto.wallet.TopUpRequest;
import com.gullydrop.dto.wallet.WalletDto;
import com.gullydrop.dto.wallet.WalletLedgerDto;
import com.gullydrop.enums.Role;
import com.gullydrop.exception.UnauthorizedException;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.WalletService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping({"/api/wallet", "/api/wallets"})
public class WalletController {

    private final WalletService walletService;
    private boolean allowDemoSelfTopUp = true;

    public WalletController(WalletService walletService) {
        this.walletService = walletService;
    }

    @Autowired(required = false)
    public void setAllowDemoSelfTopUp(@Value("${gullydrop.demo.allow-self-topup:true}") boolean allowDemoSelfTopUp) {
        this.allowDemoSelfTopUp = allowDemoSelfTopUp;
    }

    @GetMapping({"", "/me"})
    public ResponseEntity<ApiResponse<WalletDto>> getWallet(@AuthenticationPrincipal UserPrincipal principal) {
        WalletDto wallet = walletService.getWallet(principal.getId());
        return ResponseEntity.ok(ApiResponse.success(wallet, "Wallet retrieved successfully"));
    }

    @PostMapping({"/topup", "/top-up"})
    public ResponseEntity<ApiResponse<WalletDto>> topUp(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody TopUpRequest request) {
        if (!allowDemoSelfTopUp && !principal.getRoles().contains(Role.ADMIN)) {
            throw new UnauthorizedException("Self-service wallet top-up is disabled in production without an Admin or Payment Gateway webhook.");
        }
        WalletDto updatedWallet = walletService.topUp(principal.getId(), request.getAmount());
        return ResponseEntity.ok(ApiResponse.success(updatedWallet, "Wallet topped up successfully"));
    }

    @GetMapping({"/ledger", "/history"})
    public ResponseEntity<ApiResponse<List<WalletLedgerDto>>> getLedger(
            @AuthenticationPrincipal UserPrincipal principal) {
        List<WalletLedgerDto> history = walletService.getLedgerHistory(principal.getId());
        return ResponseEntity.ok(ApiResponse.success(history, "Ledger history retrieved successfully"));
    }
}
