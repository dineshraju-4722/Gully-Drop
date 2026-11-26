package com.gullydrop.controller;

import com.gullydrop.dto.buyer.WishlistItemDto;
import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.dto.product.ProductDto;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.BuyerEngagementService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/wishlist")
public class WishlistController {

    private final BuyerEngagementService engagementService;

    public WishlistController(BuyerEngagementService engagementService) {
        this.engagementService = engagementService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<WishlistItemDto>>> getWishlist(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(engagementService.getWishlist(principal.getId()), "Wishlist retrieved"));
    }

    @PostMapping("/{productId}")
    public ResponseEntity<ApiResponse<WishlistItemDto>> addToWishlist(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long productId,
            @RequestParam(defaultValue = "false") boolean favourite) {
        return ResponseEntity.ok(ApiResponse.success(
                engagementService.addToWishlist(principal.getId(), productId, favourite),
                "Product saved to wishlist"));
    }

    @PatchMapping("/{productId}/favourite")
    public ResponseEntity<ApiResponse<WishlistItemDto>> toggleFavourite(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long productId) {
        return ResponseEntity.ok(ApiResponse.success(
                engagementService.toggleFavourite(principal.getId(), productId),
                "Favourite status updated"));
    }

    @DeleteMapping("/{productId}")
    public ResponseEntity<ApiResponse<Void>> removeFromWishlist(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long productId) {
        engagementService.removeFromWishlist(principal.getId(), productId);
        return ResponseEntity.ok(ApiResponse.success(null, "Removed from wishlist"));
    }

    @GetMapping("/recently-viewed")
    public ResponseEntity<ApiResponse<List<ProductDto>>> getRecentlyViewed(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(
                engagementService.getRecentlyViewed(principal.getId()),
                "Recently viewed products retrieved"));
    }

    @PostMapping("/recently-viewed/{productId}")
    public ResponseEntity<ApiResponse<Void>> recordProductView(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long productId) {
        engagementService.recordProductView(principal.getId(), productId);
        return ResponseEntity.ok(ApiResponse.success(null, "Product view recorded"));
    }
}
