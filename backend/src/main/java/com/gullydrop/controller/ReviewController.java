package com.gullydrop.controller;

import com.gullydrop.dto.buyer.ReviewDto;
import com.gullydrop.dto.buyer.ReviewRequest;
import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.BuyerEngagementService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final BuyerEngagementService engagementService;

    public ReviewController(BuyerEngagementService engagementService) {
        this.engagementService = engagementService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ReviewDto>> submitReview(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ReviewRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(engagementService.submitReview(principal.getId(), request), "Review submitted"));
    }

    @GetMapping("/product/{productId}")
    public ResponseEntity<ApiResponse<List<ReviewDto>>> getProductReviews(@PathVariable Long productId) {
        return ResponseEntity.ok(ApiResponse.success(engagementService.getProductReviews(productId), "Product reviews retrieved"));
    }

    @GetMapping("/seller/{sellerId}")
    public ResponseEntity<ApiResponse<List<ReviewDto>>> getSellerReviews(@PathVariable Long sellerId) {
        return ResponseEntity.ok(ApiResponse.success(engagementService.getSellerReviews(sellerId), "Seller reviews retrieved"));
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<ApiResponse<List<ReviewDto>>> getOrderReviews(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(engagementService.getOrderReviews(principal.getId(), orderId), "Order reviews retrieved"));
    }

    @GetMapping("/eligible-orders/{productId}")
    public ResponseEntity<ApiResponse<List<OrderDto>>> getEligibleOrdersForProductReview(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long productId) {
        return ResponseEntity.ok(ApiResponse.success(
                engagementService.getEligibleProductReviewOrders(principal.getId(), productId),
                "Eligible orders retrieved"));
    }
}
