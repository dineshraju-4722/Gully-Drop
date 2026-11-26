package com.gullydrop.service;

import com.gullydrop.dto.matching.MatchedOrderDto;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.dto.routing.RouteResponse;
import com.gullydrop.dto.trip.PublishTripRequest;
import com.gullydrop.dto.trip.TripDto;
import com.gullydrop.entity.CommuterTrip;
import com.gullydrop.entity.Order;
import com.gullydrop.entity.User;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.enums.Role;
import com.gullydrop.enums.TripStatus;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.exception.ResourceNotFoundException;
import com.gullydrop.exception.UnauthorizedException;
import com.gullydrop.repository.CommuterTripRepository;
import com.gullydrop.repository.OrderRepository;
import com.gullydrop.repository.UserRepository;
import com.gullydrop.spatial.GeometryUtils;
import org.locationtech.jts.geom.Point;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class SpatialMatchingService {

    private final CommuterTripRepository commuterTripRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final OsrmRoutingService osrmRoutingService;
    private final UserService userService;
    private final double defaultCorridorMeters;

    public SpatialMatchingService(
            CommuterTripRepository commuterTripRepository,
            OrderRepository orderRepository,
            UserRepository userRepository,
            OsrmRoutingService osrmRoutingService,
            UserService userService,
            @Value("${gullydrop.routing.default-corridor-meters:3000}") double defaultCorridorMeters) {
        this.commuterTripRepository = commuterTripRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.osrmRoutingService = osrmRoutingService;
        this.userService = userService;
        this.defaultCorridorMeters = defaultCorridorMeters;
    }

    @Transactional
    public TripDto publishTrip(Long commuterId, PublishTripRequest request) {
        User commuter = userRepository.findById(commuterId)
                .orElseThrow(() -> new ResourceNotFoundException("Commuter not found: " + commuterId));

        if (!commuter.hasRole(Role.COMMUTER)) {
            commuter.addRole(Role.COMMUTER);
            userRepository.save(commuter);
        }

        Point origin = GeometryUtils.createPoint(request.getOriginLongitude(), request.getOriginLatitude());
        Point destination = GeometryUtils.createPoint(request.getDestinationLongitude(), request.getDestinationLatitude());

        // Calculate real OSRM driving route
        RouteResponse route = osrmRoutingService.calculateRoute(origin, destination);

        CommuterTrip trip = CommuterTrip.builder()
                .commuter(commuter)
                .originPoint(origin)
                .destinationPoint(destination)
                .routePath(route.getRouteLineString())
                .departureTime(request.getDepartureTime())
                .maxDetourMinutes(request.getMaxDetourMinutes() != null ? request.getMaxDetourMinutes() : 15)
                .availableCapacityTier(request.getAvailableCapacityTier())
                .status(TripStatus.OPEN)
                .build();

        trip = commuterTripRepository.save(trip);
        return TripDto.fromEntity(trip);
    }

    @Transactional(readOnly = true)
    public List<TripDto> getCommuterTrips(Long commuterId) {
        return commuterTripRepository.findByCommuterId(commuterId).stream()
                .map(TripDto::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<MatchedOrderDto> findMatchedOrdersForTrip(Long commuterId, Long tripId) {
        CommuterTrip trip = commuterTripRepository.findById(tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Trip not found with id: " + tripId));

        if (!trip.getCommuter().getId().equals(commuterId)) {
            throw new BadRequestException("Trip #" + tripId + " does not belong to commuter #" + commuterId);
        }

        User commuter = trip.getCommuter();
        String routeWkt = trip.getRoutePath().toText();

        // 1. Native PostGIS Corridor Query (3,000 meters buffer on both pickup and drop-off points)
        List<Order> candidates = orderRepository.findOrdersInCorridor(routeWkt, defaultCorridorMeters);

        // 2. Filter by Package Capacity & Commuter Trust Constraints + Compute Detour
        return candidates.stream()
                .filter(order -> trip.getAvailableCapacityTier().canFit(order.getProduct().getPackageTier()))
                .filter(order -> userService.canCommuterAcceptOrder(commuter, order.getItemAmount()))
                .map(order -> {
                    double detourMin = osrmRoutingService.calculateDetourMinutes(
                            trip.getOriginPoint(),
                            trip.getDestinationPoint(),
                            order.getProduct().getPickupLocation(),
                            order.getDropLocation()
                    );
                    boolean acceptable = detourMin <= trip.getMaxDetourMinutes();

                    double pickupDist = Math.round(GeometryUtils.distanceToLineStringMeters(
                            order.getProduct().getPickupLocation(), trip.getRoutePath()));
                    double dropDist = Math.round(GeometryUtils.distanceToLineStringMeters(
                            order.getDropLocation(), trip.getRoutePath()));

                    return MatchedOrderDto.builder()
                            .order(OrderDto.fromEntity(order))
                            .pickupDistanceMeters(pickupDist)
                            .dropDistanceMeters(dropDist)
                            .estimatedDetourMinutes(Math.round(detourMin * 10.0) / 10.0)
                            .isDetourAcceptable(acceptable)
                            .build();
                })
                .filter(MatchedOrderDto::isDetourAcceptable)
                .sorted(Comparator.comparingDouble(MatchedOrderDto::getEstimatedDetourMinutes))
                .collect(Collectors.toList());
    }

    @Transactional(isolation = Isolation.REPEATABLE_READ)
    public OrderDto assignOrderToTrip(Long commuterId, Long tripId, Long orderId) {
        CommuterTrip trip = commuterTripRepository.findById(tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Trip not found: " + tripId));

        if (!trip.getCommuter().getId().equals(commuterId)) {
            throw new BadRequestException("Trip #" + tripId + " does not belong to commuter #" + commuterId);
        }

        User commuter = trip.getCommuter();

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));

        if (order.getStatus() != OrderStatus.CREATED) {
            throw new BadRequestException("Order #" + orderId + " cannot be accepted. Current status: " + order.getStatus());
        }

        if (order.getBuyer().getId().equals(commuterId) || order.getSeller().getId().equals(commuterId)) {
            throw new BadRequestException("Commuter cannot deliver their own order");
        }

        // Validate KYC and trust constraints
        userService.validateCommuterEligibility(commuter, order.getItemAmount());

        // Validate package capacity
        if (!trip.getAvailableCapacityTier().canFit(order.getProduct().getPackageTier())) {
            throw new BadRequestException(String.format(
                    "Package tier %s exceeds commuter trip vehicle capacity %s",
                    order.getProduct().getPackageTier(), trip.getAvailableCapacityTier()
            ));
        }

        // Validate detour duration tolerance using actual OSRM routing
        double actualDetourMinutes = osrmRoutingService.calculateDetourMinutes(
                trip.getOriginPoint(),
                trip.getDestinationPoint(),
                order.getProduct().getPickupLocation(),
                order.getDropLocation()
        );

        if (actualDetourMinutes > trip.getMaxDetourMinutes()) {
            throw new BadRequestException(String.format(
                    "Calculated detour of %.1f minutes exceeds commuter configured tolerance of %d minutes",
                    actualDetourMinutes, trip.getMaxDetourMinutes()
            ));
        }

        // Concurrency-safe atomic database update
        int updatedRows = orderRepository.atomicAcceptOrder(orderId, commuter, trip);
        if (updatedRows == 0) {
            throw new BadRequestException("Order #" + orderId + " has already been accepted by another commuter");
        }

        Order updatedOrder = orderRepository.findById(orderId).orElseThrow();
        return OrderDto.fromEntity(updatedOrder);
    }

    @Transactional
    public TripDto updateTripStatus(Long commuterId, Long tripId, TripStatus targetStatus) {
        CommuterTrip trip = commuterTripRepository.findById(tripId)
                .orElseThrow(() -> new ResourceNotFoundException("Trip not found: " + tripId));
        if (!trip.getCommuter().getId().equals(commuterId)) {
            throw new UnauthorizedException("Trip #" + tripId + " does not belong to you.");
        }
        if (trip.getStatus() == TripStatus.COMPLETED || trip.getStatus() == TripStatus.CANCELLED) {
            throw new BadRequestException("Cannot modify trip in terminal state: " + trip.getStatus());
        }
        trip.setStatus(targetStatus);
        return TripDto.fromEntity(commuterTripRepository.save(trip));
    }
}
