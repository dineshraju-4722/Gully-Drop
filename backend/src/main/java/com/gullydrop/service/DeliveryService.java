package com.gullydrop.service;

import com.gullydrop.dto.delivery.OtpDisplayResponse;
import com.gullydrop.dto.delivery.VerifyOtpRequest;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.entity.Order;
import com.gullydrop.entity.User;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.exception.ResourceNotFoundException;
import com.gullydrop.exception.UnauthorizedException;
import com.gullydrop.repository.OrderRepository;
import com.gullydrop.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class DeliveryService {

    private static final int MAX_OTP_ATTEMPTS = 5;
    private static final Duration OTP_TTL = Duration.ofHours(24);

    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final EscrowService escrowService;
    private final PasswordEncoder passwordEncoder;
    private final StringRedisTemplate redisTemplate;

    // Resilient fallback storage
    private final Map<String, String> localOtpCache = new ConcurrentHashMap<>();
    private final Map<String, Integer> localAttemptCache = new ConcurrentHashMap<>();
    private NotificationService notificationService;

    @Autowired(required = false)
    public void setNotificationService(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    public DeliveryService(OrderRepository orderRepository,
                           UserRepository userRepository,
                           EscrowService escrowService,
                           PasswordEncoder passwordEncoder,
                           @Autowired(required = false) StringRedisTemplate redisTemplate) {
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.escrowService = escrowService;
        this.passwordEncoder = passwordEncoder;
        this.redisTemplate = redisTemplate;
    }

    public void storeOtps(Long orderId, String plainPickupOtp, String plainDeliveryOtp) {
        setCache("pickup:" + orderId, plainPickupOtp);
        setCache("delivery:" + orderId, plainDeliveryOtp);
    }

    @Transactional(readOnly = true)
    public OtpDisplayResponse getPickupOtp(Long sellerId, Long orderId) {
        Order order = getOrderOrThrow(orderId);

        if (!order.getSeller().getId().equals(sellerId)) {
            throw new UnauthorizedException("Only the seller of order #" + orderId + " can view the pickup OTP");
        }

        if (order.getStatus() != OrderStatus.CREATED && order.getStatus() != OrderStatus.MATCHED) {
            throw new BadRequestException("Pickup OTP is no longer active for status: " + order.getStatus());
        }

        String plainOtp = getCache("pickup:" + orderId);
        if (plainOtp == null) {
            throw new ResourceNotFoundException("Pickup OTP has expired or was not cached");
        }

        return OtpDisplayResponse.builder()
                .orderId(orderId)
                .otp(plainOtp)
                .description("Share this 6-digit OTP with the commuter when handing over the package")
                .build();
    }

    @Transactional(readOnly = true)
    public OtpDisplayResponse getDeliveryOtp(Long buyerId, Long orderId) {
        Order order = getOrderOrThrow(orderId);

        if (!order.getBuyer().getId().equals(buyerId)) {
            throw new UnauthorizedException("Only the buyer of order #" + orderId + " can view the delivery OTP");
        }

        if (order.getStatus() != OrderStatus.MATCHED && order.getStatus() != OrderStatus.PICKED_UP && order.getStatus() != OrderStatus.IN_TRANSIT) {
            throw new BadRequestException("Delivery OTP is not active for status: " + order.getStatus());
        }

        String plainOtp = getCache("delivery:" + orderId);
        if (plainOtp == null) {
            throw new ResourceNotFoundException("Delivery OTP has expired or was not cached");
        }

        return OtpDisplayResponse.builder()
                .orderId(orderId)
                .otp(plainOtp)
                .description("Share this 6-digit OTP with the commuter once you receive your package in good condition")
                .build();
    }

    @Transactional
    public OrderDto verifyPickup(Long commuterId, Long orderId, VerifyOtpRequest request) {
        Order order = getOrderOrThrow(orderId);

        if (order.getCommuter() == null || !order.getCommuter().getId().equals(commuterId)) {
            throw new UnauthorizedException("Only the assigned commuter can verify pickup for order #" + orderId);
        }

        if (order.getStatus() != OrderStatus.MATCHED) {
            throw new BadRequestException("Order #" + orderId + " must be in MATCHED status for pickup. Current: " + order.getStatus());
        }

        checkAttemptRateLimit("pickup:" + orderId);

        if (!passwordEncoder.matches(request.getOtp(), order.getPickupOtpHash())) {
            recordFailedAttempt("pickup:" + orderId);
            throw new BadRequestException("Invalid pickup OTP");
        }

        // OTP verified successfully!
        order.setPickupPhotoUrl(request.getPhotoUrl().trim());
        order.setStatus(OrderStatus.IN_TRANSIT);
        order = orderRepository.save(order);

        // Invalidate plaintext pickup OTP
        deleteCache("pickup:" + orderId);

        if (notificationService != null) {
            notificationService.dispatchSafely(
                    order.getBuyer().getId(),
                    "ORDER_UPDATE",
                    "Order #" + orderId + " picked up & in transit",
                    "Commuter verified pickup OTP at storefront. Track live GPS progress.",
                    "/tracking/" + orderId
            );
            notificationService.dispatchSafely(
                    order.getSeller().getId(),
                    "ORDER_UPDATE",
                    "Order #" + orderId + " handed over",
                    "Pickup OTP verified cleanly by assigned commuter.",
                    "/seller"
            );
        }

        return OrderDto.fromEntity(order);
    }

    @Transactional
    public OrderDto verifyDelivery(Long commuterId, Long orderId, VerifyOtpRequest request) {
        Order order = getOrderOrThrow(orderId);

        if (order.getCommuter() == null || !order.getCommuter().getId().equals(commuterId)) {
            throw new UnauthorizedException("Only the assigned commuter can verify delivery for order #" + orderId);
        }

        if (order.getStatus() != OrderStatus.IN_TRANSIT) {
            throw new BadRequestException("Order #" + orderId + " must be IN_TRANSIT for delivery verification. Current: " + order.getStatus());
        }

        checkAttemptRateLimit("delivery:" + orderId);

        if (!passwordEncoder.matches(request.getOtp(), order.getDeliveryOtpHash())) {
            recordFailedAttempt("delivery:" + orderId);
            throw new BadRequestException("Invalid delivery OTP");
        }

        // OTP verified successfully!
        order.setDeliveryPhotoUrl(request.getPhotoUrl().trim());
        order.setStatus(OrderStatus.DELIVERED);
        order = orderRepository.save(order);

        // Invalidate plaintext delivery OTP
        deleteCache("delivery:" + orderId);

        // Automatically trigger escrow settlement -> marks order as COMPLETED and pays seller and commuter
        escrowService.settleOrderPayout(orderId);

        // Update commuter trip milestones & trust score (Topic 2.7)
        User commuter = order.getCommuter();
        commuter.setCompletedTripsCount(commuter.getCompletedTripsCount() + 1);
        commuter.setTrustScore(Math.min(100, commuter.getTrustScore() + 5));
        userRepository.save(commuter);

        Order completedOrder = getOrderOrThrow(orderId);
        if (notificationService != null) {
            notificationService.dispatchSafely(
                    completedOrder.getBuyer().getId(),
                    "ESCROW_EVENT",
                    "Order #" + orderId + " delivered & settled",
                    "Delivery OTP verified. Escrow payment has been released.",
                    "/orders/" + orderId
            );
            notificationService.dispatchSafely(
                    completedOrder.getSeller().getId(),
                    "ESCROW_EVENT",
                    "Payout credited for Order #" + orderId,
                    "₹" + completedOrder.getItemAmount() + " released from escrow to your wallet.",
                    "/wallet"
            );
            notificationService.dispatchSafely(
                    commuter.getId(),
                    "ESCROW_EVENT",
                    "Bounty earned for Order #" + orderId,
                    "₹" + completedOrder.getDeliveryFee() + " delivery bounty credited to your wallet.",
                    "/wallet"
            );
        }
        return OrderDto.fromEntity(completedOrder);
    }

    private Order getOrderOrThrow(Long orderId) {
        return orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));
    }

    private void checkAttemptRateLimit(String key) {
        int attempts = getAttempts(key);
        if (attempts >= MAX_OTP_ATTEMPTS) {
            throw new BadRequestException("Maximum OTP verification attempts (" + MAX_OTP_ATTEMPTS + ") exceeded for this stage");
        }
    }

    private void recordFailedAttempt(String key) {
        if (redisTemplate != null) {
            try {
                redisTemplate.opsForValue().increment("attempts:" + key);
                return;
            } catch (Exception ignored) {}
        }
        localAttemptCache.merge(key, 1, Integer::sum);
    }

    private int getAttempts(String key) {
        if (redisTemplate != null) {
            try {
                String val = redisTemplate.opsForValue().get("attempts:" + key);
                return val != null ? Integer.parseInt(val) : 0;
            } catch (Exception ignored) {}
        }
        return localAttemptCache.getOrDefault(key, 0);
    }

    private void setCache(String key, String value) {
        if (redisTemplate != null) {
            try {
                redisTemplate.opsForValue().set("otp:" + key, value, OTP_TTL);
            } catch (Exception ignored) {}
        }
        localOtpCache.put(key, value);
    }

    private String getCache(String key) {
        if (redisTemplate != null) {
            try {
                String val = redisTemplate.opsForValue().get("otp:" + key);
                if (val != null) return val;
            } catch (Exception ignored) {}
        }
        return localOtpCache.get(key);
    }

    private void deleteCache(String key) {
        if (redisTemplate != null) {
            try {
                redisTemplate.delete("otp:" + key);
            } catch (Exception ignored) {}
        }
        localOtpCache.remove(key);
    }
}
