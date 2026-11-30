package com.gullydrop.service;

import com.gullydrop.dto.matching.MatchedOrderDto;
import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.dto.routing.RouteResponse;
import com.gullydrop.dto.trip.PublishTripRequest;
import com.gullydrop.dto.trip.TripDto;
import com.gullydrop.dto.trip.TripRoutePreviewRequest;
import com.gullydrop.dto.trip.TripRoutePreviewResponse;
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
import org.springframework.beans.factory.annotation.Autowired;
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
    private NotificationService notificationService;

    @Autowired(required = false)
    public void setNotificationService(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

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

    private static final double MIN_TRIP_SEPARATION_METERS = 100.0;

    @Transactional(readOnly = true)
    public TripRoutePreviewResponse previewRoute(TripRoutePreviewRequest request) {
        validateCoordinates(
                request.getOriginLatitude(),
                request.getOriginLongitude(),
                request.getDestinationLatitude(),
                request.getDestinationLongitude());

        Point origin = GeometryUtils.createPoint(request.getOriginLongitude(), request.getOriginLatitude());
        Point destination = GeometryUtils.createPoint(request.getDestinationLongitude(), request.getDestinationLatitude());

        RouteResponse route = osrmRoutingService.calculateRoute(origin, destination);
        boolean verified = "OSRM_LIVE".equals(route.getRoutingSource());
        double distanceKm = Math.round((route.getDistanceMeters() / 1000.0) * 100.0) / 100.0;
        double durationMinutes = Math.max(1.0, Math.round(route.getDurationMinutes() * 10.0) / 10.0);

        List<double[]> coords = route.getCoordinates().stream()
                .map(c -> new double[]{c.y, c.x})
                .toList();

        String note = verified
                ? "Verified road route from OSRM driving network."
                : "OSRM routing server unavailable; showing estimated urban road distance/time heuristic.";

        return TripRoutePreviewResponse.builder()
                .distanceKm(distanceKm)
                .estimatedDurationMinutes(durationMinutes)
                .routingSource(route.getRoutingSource())
                .verifiedRoute(verified)
                .routingNote(note)
                .corridorRadiusMeters((int) Math.round(defaultCorridorMeters))
                .routeCoordinates(coords)
                .build();
    }

    @Transactional
    public TripDto publishTrip(Long commuterId, PublishTripRequest request) {
        validateCoordinates(
                request.getOriginLatitude(),
                request.getOriginLongitude(),
                request.getDestinationLatitude(),
                request.getDestinationLongitude());

        User commuter = userRepository.findById(commuterId)
                .orElseThrow(() -> new ResourceNotFoundException("Commuter not found: " + commuterId));

        if (!commuter.hasRole(Role.COMMUTER)) {
            commuter.addRole(Role.COMMUTER);
            userRepository.save(commuter);
        }

        // Preserve (longitude, latitude) coordinate ordering for JTS & PostGIS SRID 4326
        Point origin = GeometryUtils.createPoint(request.getOriginLongitude(), request.getOriginLatitude());
        Point destination = GeometryUtils.createPoint(request.getDestinationLongitude(), request.getDestinationLatitude());

        // Calculate OSRM driving route (or disclosed fallback)
        RouteResponse route = osrmRoutingService.calculateRoute(origin, destination);
        if (request.isRequireVerifiedRoute() && !"OSRM_LIVE".equals(route.getRoutingSource())) {
            throw new BadRequestException(
                    "Verified OSRM road route is unavailable right now. Disable strict route verification or try again shortly.");
        }

        double distanceKm = Math.round((route.getDistanceMeters() / 1000.0) * 100.0) / 100.0;
        double durationMinutes = Math.max(1.0, Math.round(route.getDurationMinutes() * 10.0) / 10.0);

        CommuterTrip trip = CommuterTrip.builder()
                .commuter(commuter)
                .originPoint(origin)
                .destinationPoint(destination)
                .routePath(route.getRouteLineString())
                .originAddress(trimToNull(request.getOriginAddress()))
                .destinationAddress(trimToNull(request.getDestinationAddress()))
                .routeDistanceKm(distanceKm)
                .routeDurationMinutes(durationMinutes)
                .routingSource(route.getRoutingSource())
                .departureTime(request.getDepartureTime())
                .maxDetourMinutes(request.getMaxDetourMinutes() != null ? request.getMaxDetourMinutes() : 15)
                .availableCapacityTier(request.getAvailableCapacityTier())
                .status(TripStatus.OPEN)
                .build();

        trip = commuterTripRepository.save(trip);
        return TripDto.fromEntity(trip);
    }

    private void validateCoordinates(Double originLat, Double originLng, Double destLat, Double destLng) {
        if (originLat == null || originLng == null || destLat == null || destLng == null
                || !Double.isFinite(originLat) || !Double.isFinite(originLng)
                || !Double.isFinite(destLat) || !Double.isFinite(destLng)) {
            throw new BadRequestException("Valid starting location and destination coordinates are required.");
        }
        if (originLat < -90.0 || originLat > 90.0 || destLat < -90.0 || destLat > 90.0
                || originLng < -180.0 || originLng > 180.0 || destLng < -180.0 || destLng > 180.0) {
            throw new BadRequestException("Coordinates exceed valid WGS 84 bounds.");
        }
        double separationMeters = GeometryUtils.haversineMeters(originLat, originLng, destLat, destLng);
        if (separationMeters < MIN_TRIP_SEPARATION_METERS) {
            throw new BadRequestException("Starting location and destination must be at least 100 meters apart.");
        }
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed.substring(0, Math.min(255, trimmed.length()));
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
        if (notificationService != null) {
            notificationService.dispatchSafely(
                    updatedOrder.getBuyer().getId(),
                    "ORDER_UPDATE",
                    "Commuter matched to Order #" + updatedOrder.getId(),
                    commuter.getFullName() + " accepted your corridor parcel delivery.",
                    "/tracking/" + updatedOrder.getId()
            );
            notificationService.dispatchSafely(
                    updatedOrder.getSeller().getId(),
                    "ORDER_UPDATE",
                    "Commuter assigned to Order #" + updatedOrder.getId(),
                    commuter.getFullName() + " will pick up \"" + updatedOrder.getProduct().getTitle() + "\".",
                    "/seller"
            );
        }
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
