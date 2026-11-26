package com.gullydrop.controller;

import com.gullydrop.dto.cart.*;
import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.CartService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<CartSummaryDto>> getCart(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(cartService.getCart(principal.getId()), "Shopping cart retrieved"));
    }

    @PostMapping("/items")
    public ResponseEntity<ApiResponse<CartSummaryDto>> addItem(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CartItemRequest request) {
        return ResponseEntity.ok(ApiResponse.success(cartService.addItem(principal.getId(), request), "Item added to cart"));
    }

    @PutMapping("/items/{productId}")
    public ResponseEntity<ApiResponse<CartSummaryDto>> updateQuantity(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long productId,
            @Valid @RequestBody UpdateCartQuantityRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                cartService.updateQuantity(principal.getId(), productId, request.getQuantity()),
                "Cart updated"));
    }

    @DeleteMapping("/items/{productId}")
    public ResponseEntity<ApiResponse<CartSummaryDto>> removeItem(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long productId) {
        return ResponseEntity.ok(ApiResponse.success(cartService.removeItem(principal.getId(), productId), "Item removed from cart"));
    }

    @DeleteMapping
    public ResponseEntity<ApiResponse<CartSummaryDto>> clearCart(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(cartService.clearCart(principal.getId()), "Cart cleared"));
    }

    @PostMapping("/checkout-preview")
    public ResponseEntity<ApiResponse<CheckoutPreviewDto>> previewCheckout(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody(required = false) CheckoutRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                cartService.previewCheckout(principal.getId(), request),
                "Checkout breakdown computed"));
    }

    @PostMapping("/checkout")
    public ResponseEntity<ApiResponse<CheckoutResultDto>> checkout(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody(required = false) CheckoutRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                cartService.checkout(principal.getId(), request),
                "Multi-seller checkout completed and escrow locked"));
    }
}
