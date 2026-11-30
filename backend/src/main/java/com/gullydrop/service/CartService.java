package com.gullydrop.service;

import com.gullydrop.dto.cart.*;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.dto.publicapi.DeliveryEstimateRequest;
import com.gullydrop.dto.publicapi.DeliveryEstimateResponse;
import com.gullydrop.entity.*;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.exception.ResourceNotFoundException;
import com.gullydrop.repository.*;
import com.gullydrop.spatial.GeometryUtils;
import org.locationtech.jts.geom.Point;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class CartService {

    private static final BigDecimal CONSOLIDATED_COMPANION_FEE = new BigDecimal("10.00");

    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final SavedAddressRepository savedAddressRepository;
    private final OrderRepository orderRepository;
    private final WalletService walletService;
    private final DeliveryEstimateService deliveryEstimateService;
    private final EscrowService escrowService;
    private final DeliveryService deliveryService;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom secureRandom = new SecureRandom();
    private NotificationService notificationService;

    @Autowired(required = false)
    public void setNotificationService(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    public CartService(CartItemRepository cartItemRepository,
                       ProductRepository productRepository,
                       UserRepository userRepository,
                       SavedAddressRepository savedAddressRepository,
                       OrderRepository orderRepository,
                       WalletService walletService,
                       DeliveryEstimateService deliveryEstimateService,
                       EscrowService escrowService,
                       DeliveryService deliveryService,
                       PasswordEncoder passwordEncoder) {
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.savedAddressRepository = savedAddressRepository;
        this.orderRepository = orderRepository;
        this.walletService = walletService;
        this.deliveryEstimateService = deliveryEstimateService;
        this.escrowService = escrowService;
        this.deliveryService = deliveryService;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public CartSummaryDto getCart(Long userId) {
        List<CartItem> entities = cartItemRepository.findByUserIdOrderByCreatedAtAsc(userId);
        return buildCartSummary(entities, null, null);
    }

    @Transactional
    public CartSummaryDto addItem(Long userId, CartItemRequest request) {
        User buyer = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + request.getProductId()));

        if (!Boolean.TRUE.equals(product.getIsAvailable()) || (product.getStockQuantity() != null && product.getStockQuantity() <= 0)) {
            throw new BadRequestException("Product is out of stock: " + product.getTitle());
        }
        if (product.getSeller().getId().equals(userId)) {
            throw new BadRequestException("You cannot add your own listed product to cart");
        }

        CartItem existing = cartItemRepository.findByUserIdAndProductId(userId, product.getId()).orElse(null);
        int requestedQty = existing != null ? existing.getQuantity() + request.getQuantity() : request.getQuantity();
        validateStock(product, requestedQty);

        if (existing != null) {
            existing.setQuantity(requestedQty);
            cartItemRepository.save(existing);
        } else {
            cartItemRepository.save(CartItem.builder()
                    .user(buyer)
                    .product(product)
                    .quantity(requestedQty)
                    .build());
        }

        return getCart(userId);
    }

    @Transactional
    public CartSummaryDto updateQuantity(Long userId, Long productId, int quantity) {
        if (quantity <= 0) {
            cartItemRepository.deleteByUserIdAndProductId(userId, productId);
            return getCart(userId);
        }

        CartItem item = cartItemRepository.findByUserIdAndProductId(userId, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found for product: " + productId));

        validateStock(item.getProduct(), quantity);
        item.setQuantity(quantity);
        cartItemRepository.save(item);
        return getCart(userId);
    }

    @Transactional
    public CartSummaryDto removeItem(Long userId, Long productId) {
        cartItemRepository.deleteByUserIdAndProductId(userId, productId);
        return getCart(userId);
    }

    @Transactional
    public CartSummaryDto clearCart(Long userId) {
        cartItemRepository.deleteByUserId(userId);
        return getCart(userId);
    }

    @Transactional
    public CheckoutPreviewDto previewCheckout(Long userId, CheckoutRequest request) {
        List<CartItem> entities = cartItemRepository.findByUserIdOrderByCreatedAtAsc(userId);
        if (entities.isEmpty()) {
            throw new BadRequestException("Your shopping cart is empty");
        }

        ResolvedDropAddress drop = resolveDropAddress(userId, request);
        CartSummaryDto summary = buildCartSummary(entities, drop.latitude(), drop.longitude());

        BigDecimal totalDeliveryFee = summary.getSellerGroups().stream()
                .map(CartSellerGroupDto::getSuggestedDeliveryFee)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal grandTotal = summary.getTotalItemAmount().add(totalDeliveryFee).setScale(2, RoundingMode.HALF_UP);
        BigDecimal availableBalance = walletService.getWallet(userId).getAvailableBalance();
        boolean sufficientBalance = availableBalance.compareTo(grandTotal) >= 0;
        boolean noWarnings = summary.getWarnings().isEmpty();

        List<String> warnings = new ArrayList<>(summary.getWarnings());
        if (!sufficientBalance) {
            warnings.add(String.format("Wallet balance ₹%s is lower than checkout total ₹%s.", availableBalance, grandTotal));
        }

        return CheckoutPreviewDto.builder()
                .dropAddress(drop.addressLine())
                .dropLatitude(drop.latitude())
                .dropLongitude(drop.longitude())
                .sellerGroups(summary.getSellerGroups())
                .totalItemAmount(summary.getTotalItemAmount())
                .totalDeliveryFee(totalDeliveryFee)
                .grandTotal(grandTotal)
                .walletAvailableBalance(availableBalance)
                .sufficientBalance(sufficientBalance)
                .canCheckout(sufficientBalance && noWarnings)
                .warnings(warnings)
                .build();
    }

    @Transactional
    public CheckoutResultDto checkout(Long userId, CheckoutRequest request) {
        User buyer = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Buyer not found: " + userId));

        List<CartItem> entities = cartItemRepository.findByUserIdOrderByCreatedAtAsc(userId);
        if (entities.isEmpty()) {
            throw new BadRequestException("Your shopping cart is empty");
        }

        CheckoutPreviewDto preview = previewCheckout(userId, request);
        if (!Boolean.TRUE.equals(preview.getSufficientBalance())) {
            throw new BadRequestException(String.format(
                    "Insufficient wallet balance (₹%s available, ₹%s required). Please top up your wallet first.",
                    preview.getWalletAvailableBalance(), preview.getGrandTotal()));
        }
        if (!preview.getWarnings().isEmpty()) {
            throw new BadRequestException(preview.getWarnings().get(0));
        }

        Point dropLocation = GeometryUtils.createPoint(preview.getDropLongitude(), preview.getDropLatitude());
        String orderGroupId = "GD-GRP-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        Map<Long, List<CartItem>> groupedBySeller = entities.stream()
                .collect(Collectors.groupingBy(i -> i.getProduct().getSeller().getId(), LinkedHashMap::new, Collectors.toList()));

        List<OrderDto> createdOrders = new ArrayList<>();
        BigDecimal totalItemsCost = BigDecimal.ZERO;
        BigDecimal totalDeliveryCost = BigDecimal.ZERO;

        for (Map.Entry<Long, List<CartItem>> entry : groupedBySeller.entrySet()) {
            List<CartItem> sellerItems = entry.getValue();
            BigDecimal groupFee = computeSellerGroupFee(sellerItems, preview.getDropLatitude(), preview.getDropLongitude()).suggestedDeliveryFee();

            for (int idx = 0; idx < sellerItems.size(); idx++) {
                CartItem cartItem = sellerItems.get(idx);
                Product product = productRepository.findById(cartItem.getProduct().getId())
                        .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + cartItem.getProduct().getId()));
                validateStock(product, cartItem.getQuantity());

                // Reserve inventory atomically
                int remaining = (product.getStockQuantity() != null ? product.getStockQuantity() : 25) - cartItem.getQuantity();
                product.setStockQuantity(Math.max(0, remaining));
                if (remaining <= 0) {
                    product.setIsAvailable(false);
                }
                productRepository.save(product);

                // Primary parcel in storefront group carries the corridor bounty; companion items use minimum parcel fee when bundled cleanly
                BigDecimal allocatedFee;
                if (sellerItems.size() == 1) {
                    allocatedFee = groupFee;
                } else if (idx == 0) {
                    BigDecimal companionTotal = CONSOLIDATED_COMPANION_FEE.multiply(BigDecimal.valueOf(sellerItems.size() - 1));
                    allocatedFee = groupFee.subtract(companionTotal).max(CONSOLIDATED_COMPANION_FEE).setScale(2, RoundingMode.HALF_UP);
                } else {
                    allocatedFee = CONSOLIDATED_COMPANION_FEE;
                }

                BigDecimal itemAmount = product.getPrice()
                        .multiply(BigDecimal.valueOf(cartItem.getQuantity()))
                        .setScale(2, RoundingMode.HALF_UP);

                String rawPickupOtp = generateOtp();
                String rawDeliveryOtp = generateOtp();

                Order order = Order.builder()
                        .buyer(buyer)
                        .seller(product.getSeller())
                        .product(product)
                        .quantity(cartItem.getQuantity())
                        .orderGroupId(orderGroupId)
                        .dropLocation(dropLocation)
                        .dropAddress(preview.getDropAddress())
                        .itemAmount(itemAmount)
                        .deliveryFee(allocatedFee)
                        .status(OrderStatus.CREATED)
                        .pickupOtpHash(passwordEncoder.encode(rawPickupOtp))
                        .deliveryOtpHash(passwordEncoder.encode(rawDeliveryOtp))
                        .build();

                order = orderRepository.save(order);
                deliveryService.storeOtps(order.getId(), rawPickupOtp, rawDeliveryOtp);
                escrowService.lockOrderPayment(order);
                if (notificationService != null) {
                    notificationService.dispatchSafely(
                            product.getSeller().getId(),
                            "ORDER_UPDATE",
                            "New order #" + order.getId() + " placed",
                            buyer.getFullName() + " ordered \"" + product.getTitle() + "\" (₹" + itemAmount + ").",
                            "/seller"
                    );
                }

                totalItemsCost = totalItemsCost.add(itemAmount);
                totalDeliveryCost = totalDeliveryCost.add(allocatedFee);
                createdOrders.add(OrderDto.fromEntity(order));
            }
        }

        cartItemRepository.deleteByUserId(userId);
        BigDecimal remainingBalance = walletService.getWallet(userId).getAvailableBalance();

        return CheckoutResultDto.builder()
                .orderGroupId(orderGroupId)
                .orders(createdOrders)
                .totalItemAmount(totalItemsCost.setScale(2, RoundingMode.HALF_UP))
                .totalDeliveryFee(totalDeliveryCost.setScale(2, RoundingMode.HALF_UP))
                .totalPaid(totalItemsCost.add(totalDeliveryCost).setScale(2, RoundingMode.HALF_UP))
                .remainingWalletBalance(remainingBalance)
                .build();
    }

    private CartSummaryDto buildCartSummary(List<CartItem> entities, Double dropLat, Double dropLng) {
        List<String> warnings = new ArrayList<>();
        List<CartItemDto> itemDtos = entities.stream().map(CartItemDto::fromEntity).toList();

        for (CartItem item : entities) {
            Product p = item.getProduct();
            if (!Boolean.TRUE.equals(p.getIsAvailable())) {
                warnings.add("Product \"" + p.getTitle() + "\" is no longer marked available.");
            } else if (p.getStockQuantity() != null && p.getStockQuantity() < item.getQuantity()) {
                warnings.add("Only " + p.getStockQuantity() + " unit(s) remain for \"" + p.getTitle() + "\".");
            }
        }

        Map<Long, List<CartItem>> grouped = entities.stream()
                .collect(Collectors.groupingBy(i -> i.getProduct().getSeller().getId(), LinkedHashMap::new, Collectors.toList()));

        List<CartSellerGroupDto> groups = new ArrayList<>();
        for (List<CartItem> sellerItems : grouped.values()) {
            CartItem first = sellerItems.get(0);
            Product firstProduct = first.getProduct();
            List<CartItemDto> groupDtos = sellerItems.stream().map(CartItemDto::fromEntity).toList();
            BigDecimal subtotal = groupDtos.stream()
                    .map(CartItemDto::getLineTotal)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            FeeCalc feeCalc = computeSellerGroupFee(sellerItems, dropLat, dropLng);

            groups.add(CartSellerGroupDto.builder()
                    .sellerId(firstProduct.getSeller().getId())
                    .sellerName(firstProduct.getSeller().getFullName())
                    .pickupAddress(firstProduct.getPickupAddress())
                    .pickupLatitude(firstProduct.getPickupLocation() != null ? firstProduct.getPickupLocation().getY() : null)
                    .pickupLongitude(firstProduct.getPickupLocation() != null ? firstProduct.getPickupLocation().getX() : null)
                    .items(groupDtos)
                    .subtotal(subtotal)
                    .suggestedDeliveryFee(feeCalc.suggestedDeliveryFee())
                    .estimatedTransitMinutes(feeCalc.estimatedMinutes())
                    .routingSource(feeCalc.routingSource())
                    .requiredTier(feeCalc.requiredTier())
                    .build());
        }

        int totalCount = itemDtos.stream().mapToInt(CartItemDto::getQuantity).sum();
        BigDecimal totalAmount = itemDtos.stream()
                .map(CartItemDto::getLineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        return CartSummaryDto.builder()
                .items(itemDtos)
                .sellerGroups(groups)
                .totalItemCount(totalCount)
                .totalItemAmount(totalAmount)
                .warnings(warnings)
                .build();
    }

    private FeeCalc computeSellerGroupFee(List<CartItem> sellerItems, Double dropLat, Double dropLng) {
        PackageTier maxTier = sellerItems.stream()
                .map(ci -> ci.getProduct().getPackageTier())
                .max(Comparator.comparingInt(Enum::ordinal))
                .orElse(PackageTier.BACKPACK);

        Product anchor = sellerItems.get(0).getProduct();
        if (dropLat == null || dropLng == null || anchor.getPickupLocation() == null) {
            BigDecimal baseEstimate = switch (maxTier) {
                case BACKPACK -> new BigDecimal("35.00");
                case TWO_WHEELER_FOOTBOARD -> new BigDecimal("50.00");
                case CAR_TRUNK -> new BigDecimal("70.00");
            };
            return new FeeCalc(baseEstimate, null, "PENDING_ADDRESS", maxTier);
        }

        DeliveryEstimateResponse est = deliveryEstimateService.estimateDeliveryFee(
                DeliveryEstimateRequest.builder()
                        .pickupLatitude(anchor.getPickupLocation().getY())
                        .pickupLongitude(anchor.getPickupLocation().getX())
                        .dropLatitude(dropLat)
                        .dropLongitude(dropLng)
                        .packageTier(maxTier)
                        .build()
        );

        BigDecimal companionFloor = sellerItems.size() > 1
                ? CONSOLIDATED_COMPANION_FEE.multiply(BigDecimal.valueOf(sellerItems.size()))
                : CONSOLIDATED_COMPANION_FEE;

        BigDecimal suggested = est.getSuggestedDeliveryBounty().max(companionFloor).setScale(2, RoundingMode.HALF_UP);
        return new FeeCalc(suggested, est.getEstimatedTransitMinutes(), est.getRoutingSource(), maxTier);
    }

    private ResolvedDropAddress resolveDropAddress(Long userId, CheckoutRequest req) {
        if (req != null && req.getAddressId() != null) {
            SavedAddress addr = savedAddressRepository.findByIdAndUserId(req.getAddressId(), userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Saved address not found: " + req.getAddressId()));
            String formatted = addr.getAddressLine()
                    + (addr.getLandmark() != null && !addr.getLandmark().isBlank() ? " (Near " + addr.getLandmark() + ")" : "");
            return new ResolvedDropAddress(addr.getLatitude(), addr.getLongitude(), formatted);
        }
        if (req != null && req.getDropLatitude() != null && req.getDropLongitude() != null
                && req.getDropAddress() != null && !req.getDropAddress().isBlank()) {
            return new ResolvedDropAddress(req.getDropLatitude(), req.getDropLongitude(), req.getDropAddress().trim());
        }
        throw new BadRequestException("Select a saved delivery address or provide valid drop coordinates and address.");
    }

    private void validateStock(Product product, int requestedQty) {
        if (!Boolean.TRUE.equals(product.getIsAvailable())) {
            throw new BadRequestException("Product is currently unavailable: " + product.getTitle());
        }
        if (product.getStockQuantity() != null && requestedQty > product.getStockQuantity()) {
            throw new BadRequestException("Only " + product.getStockQuantity() + " unit(s) available for " + product.getTitle());
        }
    }

    private String generateOtp() {
        int code = 100000 + secureRandom.nextInt(900000);
        return String.valueOf(code);
    }

    private record ResolvedDropAddress(Double latitude, Double longitude, String addressLine) {}
    private record FeeCalc(BigDecimal suggestedDeliveryFee, Double estimatedMinutes, String routingSource, PackageTier requiredTier) {}
}
