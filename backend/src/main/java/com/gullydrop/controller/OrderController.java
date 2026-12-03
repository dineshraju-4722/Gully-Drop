package com.gullydrop.controller;

import com.gullydrop.dto.buyer.CancelOrderRequest;
import com.gullydrop.dto.buyer.OrderReceiptDto;
import com.gullydrop.dto.buyer.RefundRequestDto;
import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.dto.order.CreateOrderRequest;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<OrderDto>> createOrder(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateOrderRequest request) {
        OrderDto order = orderService.createOrder(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(order, "Order created and escrow locked successfully"));
    }

    @PostMapping("/{id}/match")
    public ResponseEntity<ApiResponse<OrderDto>> matchOrder(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestParam(required = false) Long tripId) {
        OrderDto order = orderService.matchOrder(principal.getId(), tripId, id);
        return ResponseEntity.ok(ApiResponse.success(order, "Order matched to commuter successfully"));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<OrderDto>> cancelOrder(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody(required = false) CancelOrderRequest request) {
        String reason = request != null ? request.getReason() : null;
        OrderDto order = orderService.cancelOrder(principal.getId(), id, reason);
        return ResponseEntity.ok(ApiResponse.success(order, "Order cancelled and refunded successfully"));
    }

    @PostMapping("/{id}/refund-request")
    public ResponseEntity<ApiResponse<OrderDto>> requestRefund(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody RefundRequestDto request) {
        OrderDto order = orderService.requestRefund(principal.getId(), id, request.getReason());
        return ResponseEntity.ok(ApiResponse.success(order, "Refund request submitted for review"));
    }

    @GetMapping("/{id}/receipt")
    public ResponseEntity<ApiResponse<OrderReceiptDto>> getOrderReceipt(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        OrderReceiptDto receipt = orderService.getOrderReceipt(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.success(receipt, "Order receipt generated"));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderDto>> getOrderById(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        OrderDto order = orderService.getOrderById(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.success(order, "Order details retrieved"));
    }

    @GetMapping("/buyer")
    public ResponseEntity<ApiResponse<List<OrderDto>>> getBuyerOrders(
            @AuthenticationPrincipal UserPrincipal principal) {
        List<OrderDto> orders = orderService.getBuyerOrders(principal.getId());
        return ResponseEntity.ok(ApiResponse.success(orders, "Buyer orders retrieved"));
    }

    @GetMapping("/paged")
    public ResponseEntity<ApiResponse<com.gullydrop.dto.common.PageResponse<OrderDto>>> getBuyerOrdersPaged(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(
                orderService.getBuyerOrdersPaged(principal.getId(), page, size),
                "Paginated buyer orders retrieved"));
    }

    @GetMapping("/seller")
    public ResponseEntity<ApiResponse<List<OrderDto>>> getSellerOrders(
            @AuthenticationPrincipal UserPrincipal principal) {
        List<OrderDto> orders = orderService.getSellerOrders(principal.getId());
        return ResponseEntity.ok(ApiResponse.success(orders, "Seller orders retrieved"));
    }

    @GetMapping("/commuter")
    public ResponseEntity<ApiResponse<List<OrderDto>>> getCommuterOrders(
            @AuthenticationPrincipal UserPrincipal principal) {
        List<OrderDto> orders = orderService.getCommuterOrders(principal.getId());
        return ResponseEntity.ok(ApiResponse.success(orders, "Commuter deliveries retrieved"));
    }

    @GetMapping({ "/my-orders", "/my" })
    public ResponseEntity<ApiResponse<List<OrderDto>>> getMyOrders(@AuthenticationPrincipal UserPrincipal principal) {
        List<OrderDto> buyerOrders = orderService.getBuyerOrders(principal.getId());
        List<OrderDto> sellerOrders = orderService.getSellerOrders(principal.getId());
        List<OrderDto> commuterOrders = orderService.getCommuterOrders(principal.getId());
        Set<Long> seen = new HashSet<>();
        List<OrderDto> all = new ArrayList<>();
        for (OrderDto o : buyerOrders) {
            if (seen.add(o.getId()))
                all.add(o);
        }
        for (OrderDto o : sellerOrders) {
            if (seen.add(o.getId()))
                all.add(o);
        }
        for (OrderDto o : commuterOrders) {
            if (seen.add(o.getId()))
                all.add(o);
        }
        return ResponseEntity.ok(ApiResponse.success(all, "All personal orders retrieved"));
    }
}
