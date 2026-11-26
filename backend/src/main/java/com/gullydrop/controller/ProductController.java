package com.gullydrop.controller;

import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.dto.product.CreateProductRequest;
import com.gullydrop.dto.product.ProductDto;
import com.gullydrop.dto.product.StorefrontDto;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.ProductService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ProductDto>> createProduct(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateProductRequest request) {
        ProductDto created = productService.createProduct(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(created, "Product created successfully"));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ProductDto>>> getAvailableProducts() {
        List<ProductDto> products = productService.getAvailableProducts();
        return ResponseEntity.ok(ApiResponse.success(products, "Available products retrieved"));
    }

    @GetMapping("/search")
    public ResponseEntity<ApiResponse<List<ProductDto>>> searchProducts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) PackageTier packageTier,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) BigDecimal minRating,
            @RequestParam(required = false, defaultValue = "false") Boolean inStockOnly,
            @RequestParam(required = false) Long sellerId,
            @RequestParam(required = false, defaultValue = "newest") String sort) {
        List<ProductDto> results = productService.searchProducts(
                q, category, packageTier, minPrice, maxPrice, minRating, inStockOnly, sellerId, sort);
        return ResponseEntity.ok(ApiResponse.success(results, "Filtered products retrieved"));
    }

    @GetMapping("/autocomplete")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> autocomplete(@RequestParam String q) {
        return ResponseEntity.ok(ApiResponse.success(productService.autocomplete(q), "Autocomplete matches retrieved"));
    }

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getCategories() {
        return ResponseEntity.ok(ApiResponse.success(productService.getCategories(), "Product categories retrieved"));
    }

    @GetMapping("/store/{sellerId}")
    public ResponseEntity<ApiResponse<StorefrontDto>> getStorefront(@PathVariable Long sellerId) {
        return ResponseEntity.ok(ApiResponse.success(productService.getStorefront(sellerId), "Seller storefront retrieved"));
    }

    @GetMapping("/seller")
    public ResponseEntity<ApiResponse<List<ProductDto>>> getSellerProducts(@AuthenticationPrincipal UserPrincipal principal) {
        List<ProductDto> products = productService.getSellerProducts(principal.getId());
        return ResponseEntity.ok(ApiResponse.success(products, "Seller products retrieved"));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ProductDto>> getProductById(@PathVariable Long id) {
        ProductDto product = productService.getProductById(id);
        return ResponseEntity.ok(ApiResponse.success(product, "Product details retrieved"));
    }
}
