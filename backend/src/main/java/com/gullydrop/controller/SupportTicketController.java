package com.gullydrop.controller;

import com.gullydrop.dto.buyer.SupportTicketDto;
import com.gullydrop.dto.buyer.SupportTicketRequest;
import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.BuyerEngagementService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/support/tickets")
public class SupportTicketController {

    private final BuyerEngagementService engagementService;

    public SupportTicketController(BuyerEngagementService engagementService) {
        this.engagementService = engagementService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<SupportTicketDto>>> getUserTickets(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(engagementService.getUserTickets(principal.getId()), "Support tickets retrieved"));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<SupportTicketDto>> createTicket(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SupportTicketRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(engagementService.createTicket(principal.getId(), request), "Support ticket created"));
    }
}
