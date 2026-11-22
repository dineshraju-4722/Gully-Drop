package com.gullydrop.service;

import com.gullydrop.dto.order.CreateOrderRequest;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.entity.CommuterTrip;
import com.gullydrop.entity.Order;
import com.gullydrop.entity.Product;
import com.gullydrop.entity.User;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.enums.Role;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.exception.ResourceNotFoundException;
import com.gullydrop.exception.UnauthorizedException;
import com.gullydrop.repository.CommuterTripRepository;
import com.gullydrop.repository.OrderRepository;
import com.gullydrop.repository.ProductRepository;
import com.gullydrop.repository.UserRepository;
import com.gullydrop.spatial.GeometryUtils;
import org.locationtech.jts.geom.Point;
import org.springframework.context.annotation.Lazy;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final CommuterTripRepository commuterTripRepository;
    private final EscrowService escrowService;
    private final UserService userService;
    private final DeliveryService deliveryService;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom secureRandom = new SecureRandom();

    public OrderService(OrderRepository orderRepository,
                        ProductRepository productRepository,
                        UserRepository userRepository,
                        CommuterTripRepository commuterTripRepository,
                        EscrowService escrowService,
                        UserService userService,
                        @Lazy DeliveryService deliveryService,
                        PasswordEncoder passwordEncoder) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.commuterTripRepository = commuterTripRepository;
        this.escrowService = escrowService;
        this.userService = userService;
        this.deliveryService = deliveryService;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public OrderDto createOrder(Long buyerId, CreateOrderRequest request) {
        User buyer = userRepository.findById(buyerId)
                .orElseThrow(() -> new ResourceNotFoundException("Buyer not found: " + buyerId));

        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + request.getProductId()));

        if (!product.getIsAvailable()) {
            throw new BadRequestException("Product is currently unavailable: " + product.getTitle());
        }

        if (product.getSeller().getId().equals(buyerId)) {
            throw new BadRequestException("You cannot buy your own product");
        }

        Point dropLocation = GeometryUtils.createPoint(request.getDropLongitude(), request.getDropLatitude());

        // Generate dual OTPs
        String rawPickupOtp = generateOtp();
        String rawDeliveryOtp = generateOtp();

        Order order = Order.builder()
                .buyer(buyer)
                .seller(product.getSeller())
                .product(product)
                .dropLocation(dropLocation)
                .dropAddress(request.getDropAddress().trim())
                .itemAmount(product.getPrice())
                .deliveryFee(request.getDeliveryFee())
                .status(OrderStatus.CREATED)
                .pickupOtpHash(passwordEncoder.encode(rawPickupOtp))
                .deliveryOtpHash(passwordEncoder.encode(rawDeliveryOtp))
                .build();

        order = orderRepository.save(order);

        // Store plaintext OTPs for secure authorized short-lived retrieval
        deliveryService.storeOtps(order.getId(), rawPickupOtp, rawDeliveryOtp);

        // Lock payment atomically in escrow
        escrowService.lockOrderPayment(order);

        return OrderDto.fromEntity(order);
    }

    @Transactional
    public OrderDto matchOrder(Long commuterId, Long tripId, Long orderId) {
        User commuter = userRepository.findById(commuterId)
                .orElseThrow(() -> new ResourceNotFoundException("Commuter not found: " + commuterId));

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));

        if (order.getStatus() != OrderStatus.CREATED) {
            throw new BadRequestException("Order #" + orderId + " cannot be accepted. Current status: " + order.getStatus());
        }

        if (order.getBuyer().getId().equals(commuterId) || order.getSeller().getId().equals(commuterId)) {
            throw new BadRequestException("Commuter cannot be the buyer or seller of the same order");
        }

        // Validate KYC and trust constraints
        userService.validateCommuterEligibility(commuter, order.getItemAmount());

        CommuterTrip trip = null;
        if (tripId != null) {
            trip = commuterTripRepository.findById(tripId)
                    .orElseThrow(() -> new ResourceNotFoundException("Trip not found: " + tripId));
            if (!trip.getCommuter().getId().equals(commuterId)) {
                throw new BadRequestException("Trip does not belong to this commuter");
            }
        }

        order.setCommuter(commuter);
        order.setTrip(trip);
        order.setStatus(OrderStatus.MATCHED);
        order = orderRepository.save(order);

        return OrderDto.fromEntity(order);
    }

    @Transactional
    public OrderDto transitionState(Long userId, Long orderId, OrderStatus targetStatus) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));

        validateParticipant(userId, order);
        validateTransition(order.getStatus(), targetStatus);

        order.setStatus(targetStatus);
        order = orderRepository.save(order);
        return OrderDto.fromEntity(order);
    }

    @Transactional
    public OrderDto cancelOrder(Long userId, Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));

        validateParticipant(userId, order);

        if (order.getStatus() != OrderStatus.CREATED && order.getStatus() != OrderStatus.MATCHED) {
            throw new BadRequestException("Cannot cancel order in status: " + order.getStatus() + ". Only CREATED or MATCHED orders may be cancelled.");
        }

        escrowService.refundOrderPayment(orderId);
        return OrderDto.fromEntity(order);
    }

    @Transactional(readOnly = true)
    public OrderDto getOrderById(Long userId, Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        validateParticipant(userId, order);
        return OrderDto.fromEntity(order);
    }

    @Transactional(readOnly = true)
    public List<OrderDto> getBuyerOrders(Long buyerId) {
        return orderRepository.findByBuyerId(buyerId).stream()
                .map(OrderDto::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<OrderDto> getSellerOrders(Long sellerId) {
        return orderRepository.findBySellerId(sellerId).stream()
                .map(OrderDto::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<OrderDto> getCommuterOrders(Long commuterId) {
        return orderRepository.findByCommuterId(commuterId).stream()
                .map(OrderDto::fromEntity)
                .collect(Collectors.toList());
    }

    private void validateParticipant(Long userId, Order order) {
        User user = userRepository.findById(userId).orElseThrow();
        if (user.hasRole(Role.ADMIN)) {
            return;
        }

        boolean isBuyer = order.getBuyer().getId().equals(userId);
        boolean isSeller = order.getSeller().getId().equals(userId);
        boolean isCommuter = order.getCommuter() != null && order.getCommuter().getId().equals(userId);

        if (!isBuyer && !isSeller && !isCommuter) {
            throw new UnauthorizedException("You are not an authorized participant for order #" + order.getId());
        }
    }

    private void validateTransition(OrderStatus current, OrderStatus target) {
        switch (current) {
            case CREATED -> {
                if (target != OrderStatus.MATCHED && target != OrderStatus.CANCELLED) {
                    throw new BadRequestException("Illegal transition from " + current + " to " + target);
                }
            }
            case MATCHED -> {
                if (target != OrderStatus.PICKED_UP && target != OrderStatus.CANCELLED) {
                    throw new BadRequestException("Illegal transition from " + current + " to " + target);
                }
            }
            case PICKED_UP -> {
                if (target != OrderStatus.IN_TRANSIT) {
                    throw new BadRequestException("Illegal transition from " + current + " to " + target);
                }
            }
            case IN_TRANSIT -> {
                if (target != OrderStatus.DELIVERED) {
                    throw new BadRequestException("Illegal transition from " + current + " to " + target);
                }
            }
            case DELIVERED -> {
                if (target != OrderStatus.COMPLETED) {
                    throw new BadRequestException("Illegal transition from " + current + " to " + target);
                }
            }
            case COMPLETED, CANCELLED -> throw new BadRequestException("Cannot transition from terminal state " + current);
        }
    }

    private String generateOtp() {
        int otp = 100000 + secureRandom.nextInt(900000);
        return String.valueOf(otp);
    }
}
