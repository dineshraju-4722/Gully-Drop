package com.gullydrop.service;

import com.gullydrop.dto.commuter.*;
import com.gullydrop.dto.trip.TripDto;
import com.gullydrop.dto.user.TrustStatusDto;
import com.gullydrop.dto.wallet.WalletDto;
import com.gullydrop.entity.*;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.enums.Role;
import com.gullydrop.enums.TripStatus;
import com.gullydrop.exception.UnauthorizedException;
import com.gullydrop.repository.*;
import com.gullydrop.spatial.GeometryUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CommuterPortalUnitTest {

    @Mock private CommuterVehicleRepository vehicleRepository;
    @Mock private SavedRouteRepository savedRouteRepository;
    @Mock private DeliveryIssueRepository issueRepository;
    @Mock private CommuterTripRepository tripRepository;
    @Mock private OrderRepository orderRepository;
    @Mock private UserRepository userRepository;
    @Mock private WalletService walletService;
    @Mock private TrustService trustService;
    @Mock private SpatialMatchingService spatialMatchingService;

    private CommuterService commuterService;
    private User commuter;
    private User stranger;
    private Order assignedOrder;

    @BeforeEach
    void setUp() {
        commuterService = new CommuterService(
                vehicleRepository, savedRouteRepository, issueRepository,
                tripRepository, orderRepository, userRepository,
                walletService, trustService, spatialMatchingService);

        commuter = User.builder().id(30L).fullName("Arjun Commuter").roles("BUYER").build();
        stranger = User.builder().id(99L).fullName("Other User").roles("BUYER").build();
        Product product = Product.builder().id(1L).title("Coffee Beans").build();
        assignedOrder = Order.builder()
                .id(55L).buyer(stranger).seller(stranger).commuter(commuter)
                .product(product).itemAmount(new BigDecimal("300.00"))
                .deliveryFee(new BigDecimal("45.00")).status(OrderStatus.IN_TRANSIT)
                .dropAddress("Indiranagar").updatedAt(Instant.now()).build();
    }

    @Test
    void registeringVehicleAndLaunchingSavedRouteWorksAndGrantsCommuterRole() {
        when(userRepository.findById(commuter.getId())).thenReturn(Optional.of(commuter));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(vehicleRepository.findByUserIdOrderByIsPrimaryDescUpdatedAtDesc(commuter.getId())).thenReturn(List.of());
        when(vehicleRepository.save(any(CommuterVehicle.class))).thenAnswer(inv -> {
            CommuterVehicle v = inv.getArgument(0);
            v.setId(7L);
            return v;
        });

        CommuterVehicleDto vehicle = commuterService.addVehicle(commuter.getId(), CommuterVehicleRequest.builder()
                .vehicleType("TWO_WHEELER").modelName("Activa 6G").registrationNumber("KA-01-XY-1234")
                .capacityTier(PackageTier.TWO_WHEELER_FOOTBOARD).build());

        assertTrue(commuter.hasRole(Role.COMMUTER));
        assertTrue(vehicle.getIsPrimary());
        assertEquals("Activa 6G", vehicle.getModelName());

        SavedRoute route = SavedRoute.builder()
                .id(12L).user(commuter).routeName("Morning Office Hop")
                .originLabel("Jayanagar").originLatitude(12.9298).originLongitude(77.5841)
                .destinationLabel("MG Road").destinationLatitude(12.9756).destinationLongitude(77.6066)
                .maxDetourMinutes(15).capacityTier(PackageTier.TWO_WHEELER_FOOTBOARD).build();
        when(savedRouteRepository.findByIdAndUserId(12L, commuter.getId())).thenReturn(Optional.of(route));
        when(spatialMatchingService.publishTrip(eq(commuter.getId()), any())).thenReturn(
                TripDto.builder().id(901L).commuterId(commuter.getId()).status(TripStatus.OPEN).build());

        TripDto trip = commuterService.launchTripFromSavedRoute(commuter.getId(), 12L, null);
        assertEquals(901L, trip.getId());
    }

    @Test
    void reportingIssueEnforcesOrderParticipationAndAnalyticsComputesEscrowEarnings() {
        User outsider = User.builder().id(555L).fullName("Outsider").roles("BUYER").build();
        when(userRepository.findById(555L)).thenReturn(Optional.of(outsider));
        when(orderRepository.findById(55L)).thenReturn(Optional.of(assignedOrder));

        assertThrows(UnauthorizedException.class, () ->
                commuterService.reportIssue(555L, DeliveryIssueRequest.builder()
                        .orderId(55L).issueType("TRAFFIC_DELAY").severity("LOW").notes("Blocked").build()));

        when(userRepository.findById(commuter.getId())).thenReturn(Optional.of(commuter));
        when(issueRepository.save(any(DeliveryIssue.class))).thenAnswer(inv -> {
            DeliveryIssue i = inv.getArgument(0);
            i.setId(44L);
            return i;
        });

        DeliveryIssueDto issue = commuterService.reportIssue(commuter.getId(), DeliveryIssueRequest.builder()
                .orderId(55L).issueType("RECIPIENT_UNREACHABLE").severity("MEDIUM").notes("Gate locked").build());
        assertEquals(44L, issue.getId());

        Order delivered = Order.builder()
                .id(56L).buyer(stranger).seller(stranger).commuter(commuter)
                .product(assignedOrder.getProduct()).itemAmount(new BigDecimal("200.00"))
                .deliveryFee(new BigDecimal("60.00")).status(OrderStatus.COMPLETED)
                .dropAddress("HSR").updatedAt(Instant.now()).build();

        when(tripRepository.findByCommuterId(commuter.getId())).thenReturn(List.of(
                CommuterTrip.builder().id(1L).commuter(commuter).originPoint(GeometryUtils.createPoint(77.5, 12.9)).status(TripStatus.OPEN).build()
        ));
        when(orderRepository.findByCommuterId(commuter.getId())).thenReturn(List.of(assignedOrder, delivered));
        when(walletService.getWallet(commuter.getId())).thenReturn(WalletDto.builder().availableBalance(new BigDecimal("1200.00")).build());
        when(trustService.getTrustStatus(commuter.getId())).thenReturn(TrustStatusDto.builder().trustScore(85).canAcceptOrders(true).build());

        CommuterAnalyticsDto analytics = commuterService.getAnalytics(commuter.getId());
        assertEquals(new BigDecimal("60.00"), analytics.getTotalEarnedBounty());
        assertEquals(new BigDecimal("45.00"), analytics.getPendingEscrowBounty());
        assertEquals(1L, analytics.getCompletedDeliveriesCount());
    }
}
