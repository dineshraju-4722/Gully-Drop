package com.gullydrop.service;

import com.gullydrop.dto.commuter.*;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.dto.trip.PublishTripRequest;
import com.gullydrop.dto.trip.TripDto;
import com.gullydrop.dto.user.TrustStatusDto;
import com.gullydrop.entity.*;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.enums.Role;
import com.gullydrop.enums.TripStatus;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.exception.ResourceNotFoundException;
import com.gullydrop.exception.UnauthorizedException;
import com.gullydrop.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;

@Service
public class CommuterService {

    private final CommuterVehicleRepository vehicleRepository;
    private final SavedRouteRepository savedRouteRepository;
    private final DeliveryIssueRepository issueRepository;
    private final CommuterTripRepository tripRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final WalletService walletService;
    private final TrustService trustService;
    private final SpatialMatchingService spatialMatchingService;

    public CommuterService(CommuterVehicleRepository vehicleRepository,
                           SavedRouteRepository savedRouteRepository,
                           DeliveryIssueRepository issueRepository,
                           CommuterTripRepository tripRepository,
                           OrderRepository orderRepository,
                           UserRepository userRepository,
                           WalletService walletService,
                           TrustService trustService,
                           SpatialMatchingService spatialMatchingService) {
        this.vehicleRepository = vehicleRepository;
        this.savedRouteRepository = savedRouteRepository;
        this.issueRepository = issueRepository;
        this.tripRepository = tripRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.walletService = walletService;
        this.trustService = trustService;
        this.spatialMatchingService = spatialMatchingService;
    }

    // --- Vehicles ---

    @Transactional(readOnly = true)
    public List<CommuterVehicleDto> getVehicles(Long userId) {
        return vehicleRepository.findByUserIdOrderByIsPrimaryDescUpdatedAtDesc(userId).stream()
                .map(CommuterVehicleDto::fromEntity)
                .toList();
    }

    @Transactional
    public CommuterVehicleDto addVehicle(Long userId, CommuterVehicleRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        if (!user.hasRole(Role.COMMUTER)) {
            user.addRole(Role.COMMUTER);
            userRepository.save(user);
        }

        List<CommuterVehicle> existing = vehicleRepository.findByUserIdOrderByIsPrimaryDescUpdatedAtDesc(userId);
        boolean primary = Boolean.TRUE.equals(request.getIsPrimary()) || existing.isEmpty();
        if (primary) {
            existing.forEach(v -> v.setIsPrimary(false));
            vehicleRepository.saveAll(existing);
        }

        CommuterVehicle vehicle = CommuterVehicle.builder()
                .user(user)
                .vehicleType(request.getVehicleType())
                .modelName(request.getModelName().trim())
                .registrationNumber(request.getRegistrationNumber() != null ? request.getRegistrationNumber().trim() : null)
                .capacityTier(request.getCapacityTier())
                .color(request.getColor() != null ? request.getColor().trim() : null)
                .isPrimary(primary)
                .build();

        return CommuterVehicleDto.fromEntity(vehicleRepository.save(vehicle));
    }

    @Transactional
    public CommuterVehicleDto setPrimaryVehicle(Long userId, Long vehicleId) {
        CommuterVehicle target = vehicleRepository.findByIdAndUserId(vehicleId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle not found: " + vehicleId));
        List<CommuterVehicle> all = vehicleRepository.findByUserIdOrderByIsPrimaryDescUpdatedAtDesc(userId);
        all.forEach(v -> v.setIsPrimary(v.getId().equals(vehicleId)));
        vehicleRepository.saveAll(all);
        return CommuterVehicleDto.fromEntity(target);
    }

    @Transactional
    public void deleteVehicle(Long userId, Long vehicleId) {
        CommuterVehicle v = vehicleRepository.findByIdAndUserId(vehicleId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle not found: " + vehicleId));
        vehicleRepository.delete(v);
    }

    // --- Saved Commute Routes ---

    @Transactional(readOnly = true)
    public List<SavedRouteDto> getSavedRoutes(Long userId) {
        return savedRouteRepository.findByUserIdOrderByUpdatedAtDesc(userId).stream()
                .map(SavedRouteDto::fromEntity)
                .toList();
    }

    @Transactional
    public SavedRouteDto createSavedRoute(Long userId, SavedRouteRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        if (!user.hasRole(Role.COMMUTER)) {
            user.addRole(Role.COMMUTER);
            userRepository.save(user);
        }

        SavedRoute route = SavedRoute.builder()
                .user(user)
                .routeName(request.getRouteName().trim())
                .originLabel(request.getOriginLabel().trim())
                .originLatitude(request.getOriginLatitude())
                .originLongitude(request.getOriginLongitude())
                .destinationLabel(request.getDestinationLabel().trim())
                .destinationLatitude(request.getDestinationLatitude())
                .destinationLongitude(request.getDestinationLongitude())
                .preferredDepartureTime(request.getPreferredDepartureTime())
                .daysOfWeek(request.getDaysOfWeek())
                .maxDetourMinutes(request.getMaxDetourMinutes())
                .capacityTier(request.getCapacityTier())
                .isActive(Boolean.TRUE.equals(request.getIsActive()))
                .build();

        return SavedRouteDto.fromEntity(savedRouteRepository.save(route));
    }

    @Transactional
    public void deleteSavedRoute(Long userId, Long routeId) {
        SavedRoute route = savedRouteRepository.findByIdAndUserId(routeId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Saved route not found: " + routeId));
        savedRouteRepository.delete(route);
    }

    @Transactional
    public TripDto launchTripFromSavedRoute(Long userId, Long routeId, Instant departureOverride) {
        SavedRoute route = savedRouteRepository.findByIdAndUserId(routeId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Saved route not found: " + routeId));

        PublishTripRequest req = PublishTripRequest.builder()
                .originLatitude(route.getOriginLatitude())
                .originLongitude(route.getOriginLongitude())
                .destinationLatitude(route.getDestinationLatitude())
                .destinationLongitude(route.getDestinationLongitude())
                .originAddress(route.getOriginLabel())
                .destinationAddress(route.getDestinationLabel())
                .departureTime(departureOverride != null ? departureOverride : Instant.now().plusSeconds(900))
                .maxDetourMinutes(route.getMaxDetourMinutes())
                .availableCapacityTier(route.getCapacityTier())
                .build();

        return spatialMatchingService.publishTrip(userId, req);
    }

    // --- Delivery Issue Reporting ---

    @Transactional
    public DeliveryIssueDto reportIssue(Long userId, DeliveryIssueRequest request) {
        User reporter = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + request.getOrderId()));

        boolean isParticipant = order.getBuyer().getId().equals(userId)
                || order.getSeller().getId().equals(userId)
                || (order.getCommuter() != null && order.getCommuter().getId().equals(userId));
        if (!isParticipant) {
            throw new UnauthorizedException("You can only log delivery issues on your assigned orders.");
        }

        DeliveryIssue issue = DeliveryIssue.builder()
                .order(order)
                .reporter(reporter)
                .issueType(request.getIssueType().trim())
                .severity(request.getSeverity())
                .notes(request.getNotes().trim())
                .build();

        return DeliveryIssueDto.fromEntity(issueRepository.save(issue));
    }

    @Transactional(readOnly = true)
    public List<DeliveryIssueDto> getMyReportedIssues(Long userId) {
        return issueRepository.findByReporterIdOrderByCreatedAtDesc(userId).stream()
                .map(DeliveryIssueDto::fromEntity)
                .toList();
    }

    // --- Earnings & History Analytics ---

    @Transactional
    public CommuterAnalyticsDto getAnalytics(Long commuterId) {
        List<CommuterTrip> trips = tripRepository.findByCommuterId(commuterId);
        List<Order> deliveries = orderRepository.findByCommuterId(commuterId);

        long activeTrips = trips.stream()
                .filter(t -> t.getStatus() == TripStatus.OPEN || t.getStatus() == TripStatus.ACTIVE)
                .count();

        long activeDeliveries = deliveries.stream()
                .filter(o -> o.getStatus() == OrderStatus.MATCHED
                        || o.getStatus() == OrderStatus.PICKED_UP
                        || o.getStatus() == OrderStatus.IN_TRANSIT)
                .count();

        List<Order> completed = deliveries.stream()
                .filter(o -> o.getStatus() == OrderStatus.DELIVERED || o.getStatus() == OrderStatus.COMPLETED)
                .sorted(Comparator.comparing(Order::getUpdatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();

        BigDecimal earned = completed.stream()
                .map(Order::getDeliveryFee)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal pendingEscrow = deliveries.stream()
                .filter(o -> o.getStatus() == OrderStatus.MATCHED
                        || o.getStatus() == OrderStatus.PICKED_UP
                        || o.getStatus() == OrderStatus.IN_TRANSIT)
                .map(Order::getDeliveryFee)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal availableBalance = walletService != null
                ? walletService.getWallet(commuterId).getAvailableBalance()
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        TrustStatusDto trust = trustService != null ? trustService.getTrustStatus(commuterId) : null;

        return CommuterAnalyticsDto.builder()
                .commuterId(commuterId)
                .activeTripsCount(activeTrips)
                .activeDeliveriesCount(activeDeliveries)
                .completedDeliveriesCount((long) completed.size())
                .totalEarnedBounty(earned)
                .pendingEscrowBounty(pendingEscrow)
                .availableWalletBalance(availableBalance)
                .trustStatus(trust)
                .recentCompletedDeliveries(completed.stream().limit(10).map(OrderDto::fromEntity).toList())
                .build();
    }
}
