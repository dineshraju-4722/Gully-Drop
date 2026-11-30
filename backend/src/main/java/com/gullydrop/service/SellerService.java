package com.gullydrop.service;

import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.dto.product.ProductDto;
import com.gullydrop.dto.seller.SellerAnalyticsDto;
import com.gullydrop.dto.seller.SellerStoreDto;
import com.gullydrop.dto.seller.SellerStoreRequest;
import com.gullydrop.entity.Order;
import com.gullydrop.entity.Product;
import com.gullydrop.entity.SellerStore;
import com.gullydrop.entity.User;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.enums.Role;
import com.gullydrop.exception.ResourceNotFoundException;
import com.gullydrop.exception.UnauthorizedException;
import com.gullydrop.repository.OrderRepository;
import com.gullydrop.repository.ProductRepository;
import com.gullydrop.repository.SellerStoreRepository;
import com.gullydrop.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
public class SellerService {

    private final SellerStoreRepository storeRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final WalletService walletService;
    private NotificationService notificationService;

    @Autowired(required = false)
    public void setNotificationService(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    public SellerService(SellerStoreRepository storeRepository,
                         ProductRepository productRepository,
                         OrderRepository orderRepository,
                         UserRepository userRepository,
                         WalletService walletService) {
        this.storeRepository = storeRepository;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.walletService = walletService;
    }

    @Transactional(readOnly = true)
    public SellerStoreDto getStoreProfile(Long sellerId) {
        return storeRepository.findBySellerId(sellerId)
                .map(SellerStoreDto::fromEntity)
                .orElse(null);
    }

    @Transactional
    public SellerStoreDto upsertStoreProfile(Long sellerId, SellerStoreRequest request) {
        User seller = userRepository.findById(sellerId)
                .orElseThrow(() -> new ResourceNotFoundException("Seller account not found: " + sellerId));

        if (!seller.hasRole(Role.SELLER)) {
            seller.addRole(Role.SELLER);
            userRepository.save(seller);
        }

        SellerStore store = storeRepository.findBySellerId(sellerId)
                .orElseGet(() -> SellerStore.builder().seller(seller).build());

        store.setStoreName(request.getStoreName().trim());
        store.setTagline(request.getTagline() != null ? request.getTagline().trim() : null);
        store.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);
        store.setPrimaryCategory(request.getPrimaryCategory() != null ? request.getPrimaryCategory().trim() : null);
        store.setLogoUrl(request.getLogoUrl() != null && !request.getLogoUrl().isBlank() ? request.getLogoUrl().trim() : null);
        store.setBannerUrl(request.getBannerUrl() != null && !request.getBannerUrl().isBlank() ? request.getBannerUrl().trim() : null);
        store.setAddressLine(request.getAddressLine().trim());
        store.setLatitude(request.getLatitude());
        store.setLongitude(request.getLongitude());
        store.setOpeningHours(request.getOpeningHours() != null && !request.getOpeningHours().isBlank()
                ? request.getOpeningHours().trim()
                : "09:00 - 21:00");
        store.setIsOpen(request.getIsOpen() == null || request.getIsOpen());
        store.setOnHoliday(Boolean.TRUE.equals(request.getOnHoliday()));
        store.setHolidayNote(request.getHolidayNote() != null ? request.getHolidayNote().trim() : null);

        return SellerStoreDto.fromEntity(storeRepository.save(store));
    }

    @Transactional(readOnly = true)
    public List<OrderDto> getSellerOrders(Long sellerId, OrderStatus statusFilter, String query) {
        String q = query != null ? query.trim().toLowerCase() : "";
        return orderRepository.findBySellerId(sellerId).stream()
                .filter(o -> statusFilter == null || o.getStatus() == statusFilter)
                .filter(o -> {
                    if (q.isEmpty()) return true;
                    String title = o.getProduct().getTitle().toLowerCase();
                    String buyer = o.getBuyer().getFullName().toLowerCase();
                    String idStr = String.valueOf(o.getId());
                    return title.contains(q) || buyer.contains(q) || idStr.contains(q);
                })
                .sorted(Comparator.comparing(Order::getCreatedAt).reversed())
                .map(OrderDto::fromEntity)
                .toList();
    }

    @Transactional
    public OrderDto confirmOrderReadyForPickup(Long sellerId, Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        if (!order.getSeller().getId().equals(sellerId)) {
            throw new UnauthorizedException("You can only prepare orders belonging to your storefront.");
        }
        order.setSellerPrepConfirmed(true);
        Order saved = orderRepository.save(order);
        if (notificationService != null) {
            notificationService.dispatchSafely(
                    saved.getBuyer().getId(),
                    "ORDER_UPDATE",
                    "Order #" + saved.getId() + " ready for pickup",
                    "Seller confirmed \"" + saved.getProduct().getTitle() + "\" is packed and ready.",
                    "/orders/" + saved.getId()
            );
            if (saved.getCommuter() != null) {
                notificationService.dispatchSafely(
                        saved.getCommuter().getId(),
                        "ORDER_UPDATE",
                        "Order #" + saved.getId() + " ready at storefront",
                        "Seller counter confirmed pickup readiness.",
                        "/commuter"
                );
            }
        }
        return OrderDto.fromEntity(saved);
    }

    @Transactional
    public SellerAnalyticsDto getAnalytics(Long sellerId) {
        List<Product> products = productRepository.findBySellerId(sellerId);
        List<Order> orders = orderRepository.findBySellerId(sellerId);

        long activeCount = products.stream().filter(p -> Boolean.TRUE.equals(p.getIsAvailable())).count();
        List<ProductDto> lowStockItems = products.stream()
                .filter(p -> {
                    int stock = p.getStockQuantity() != null ? p.getStockQuantity() : 0;
                    int threshold = p.getLowStockThreshold() != null ? p.getLowStockThreshold() : 5;
                    return stock <= threshold;
                })
                .map(ProductDto::fromEntity)
                .toList();

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (OrderStatus s : OrderStatus.values()) {
            byStatus.put(s.name(), 0L);
        }

        BigDecimal realized = BigDecimal.ZERO;
        BigDecimal pendingEscrow = BigDecimal.ZERO;
        long pendingPickup = 0;
        long completedCount = 0;

        Map<Long, SalesAcc> productSales = new LinkedHashMap<>();

        for (Order o : orders) {
            byStatus.merge(o.getStatus().name(), 1L, Long::sum);

            if (o.getStatus() == OrderStatus.CREATED || o.getStatus() == OrderStatus.MATCHED) {
                pendingPickup++;
            }
            if (o.getStatus() == OrderStatus.DELIVERED || o.getStatus() == OrderStatus.COMPLETED) {
                completedCount++;
                realized = realized.add(o.getItemAmount());

                Long pid = o.getProduct().getId();
                SalesAcc acc = productSales.computeIfAbsent(pid, k -> new SalesAcc(pid, o.getProduct().getTitle()));
                acc.units += (o.getQuantity() != null ? o.getQuantity() : 1);
                acc.revenue = acc.revenue.add(o.getItemAmount());
            } else if (o.getStatus() != OrderStatus.CANCELLED) {
                pendingEscrow = pendingEscrow.add(o.getItemAmount());
            }
        }

        List<SellerAnalyticsDto.ProductSalesRow> topProducts = productSales.values().stream()
                .sorted(Comparator.comparing((SalesAcc a) -> a.revenue).reversed())
                .limit(5)
                .map(a -> SellerAnalyticsDto.ProductSalesRow.builder()
                        .productId(a.productId)
                        .title(a.title)
                        .unitsSold(a.units)
                        .grossRevenue(a.revenue.setScale(2, RoundingMode.HALF_UP))
                        .build())
                .toList();

        BigDecimal availableBalance = walletService != null
                ? walletService.getWallet(sellerId).getAvailableBalance()
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        return SellerAnalyticsDto.builder()
                .sellerId(sellerId)
                .totalProducts((long) products.size())
                .activeProducts(activeCount)
                .lowStockCount((long) lowStockItems.size())
                .totalOrders((long) orders.size())
                .pendingPickupOrders(pendingPickup)
                .completedOrders(completedCount)
                .realizedRevenue(realized.setScale(2, RoundingMode.HALF_UP))
                .pendingEscrowRevenue(pendingEscrow.setScale(2, RoundingMode.HALF_UP))
                .availableWalletBalance(availableBalance)
                .ordersByStatus(byStatus)
                .topProducts(topProducts)
                .lowStockProducts(lowStockItems)
                .build();
    }

    @Transactional(readOnly = true)
    public String exportOrdersCsv(Long sellerId) {
        List<OrderDto> orders = getSellerOrders(sellerId, null, null);
        StringBuilder sb = new StringBuilder();
        sb.append("Order ID,Created At,Product,Quantity,Buyer,Commuter,Status,Item Revenue (INR),Delivery Bounty (INR),Prep Confirmed\n");
        for (OrderDto o : orders) {
            sb.append(o.getId()).append(',')
              .append(escapeCsv(o.getCreatedAt() != null ? o.getCreatedAt().toString() : "")).append(',')
              .append(escapeCsv(o.getProductTitle())).append(',')
              .append(o.getQuantity() != null ? o.getQuantity() : 1).append(',')
              .append(escapeCsv(o.getBuyerName())).append(',')
              .append(escapeCsv(o.getCommuterName() != null ? o.getCommuterName() : "Unassigned")).append(',')
              .append(o.getStatus()).append(',')
              .append(o.getItemAmount()).append(',')
              .append(o.getDeliveryFee()).append(',')
              .append(Boolean.TRUE.equals(o.getSellerPrepConfirmed()))
              .append('\n');
        }
        return sb.toString();
    }

    private String escapeCsv(String value) {
        if (value == null) return "\"\"";
        return "\"" + value.replace("\"", "\"\"") + "\"";
    }

    private static class SalesAcc {
        final Long productId;
        final String title;
        long units = 0;
        BigDecimal revenue = BigDecimal.ZERO;

        SalesAcc(Long productId, String title) {
            this.productId = productId;
            this.title = title;
        }
    }
}
