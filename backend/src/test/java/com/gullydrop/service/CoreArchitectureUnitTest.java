package com.gullydrop.service;

import com.gullydrop.dto.order.OrderDto;
import com.gullydrop.dto.user.TrustStatusDto;
import com.gullydrop.dto.user.UserDto;
import com.gullydrop.dto.wallet.WalletDto;
import com.gullydrop.entity.Order;
import com.gullydrop.entity.Product;
import com.gullydrop.entity.User;
import com.gullydrop.entity.Wallet;
import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.enums.Role;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.repository.UserRepository;
import com.gullydrop.spatial.GeometryUtils;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.LineString;
import org.locationtech.jts.geom.Point;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CoreArchitectureUnitTest {

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private UserService userService;

    @InjectMocks
    private TrustService trustService;

    @Test
    @DisplayName("WalletDto and OrderDto compute totalBalance, totalAmount, and packageTier accurately")
    void testComputedDtoFields() {
        User buyer = User.builder().id(1L).fullName("Buyer").roles("BUYER").build();
        User seller = User.builder().id(2L).fullName("Seller").roles("SELLER").build();
        Product product = Product.builder()
                .id(10L)
                .seller(seller)
                .title("Filter Coffee")
                .packageTier(PackageTier.BACKPACK)
                .pickupAddress("Indiranagar")
                .build();

        Wallet wallet = Wallet.builder()
                .id(5L)
                .user(buyer)
                .availableBalance(new BigDecimal("850.50"))
                .lockedEscrowBalance(new BigDecimal("149.50"))
                .version(1L)
                .build();

        WalletDto walletDto = WalletDto.fromEntity(wallet);
        assertThat(walletDto.getTotalBalance()).isEqualByComparingTo("1000.00");

        Order order = Order.builder()
                .id(20L)
                .buyer(buyer)
                .seller(seller)
                .product(product)
                .dropAddress("Koramangala")
                .itemAmount(new BigDecimal("220.00"))
                .deliveryFee(new BigDecimal("40.00"))
                .status(OrderStatus.CREATED)
                .build();

        OrderDto orderDto = OrderDto.fromEntity(order);
        assertThat(orderDto.getTotalAmount()).isEqualByComparingTo("260.00");
        assertThat(orderDto.getPackageTier()).isEqualTo(PackageTier.BACKPACK);
    }

    @Test
    @DisplayName("UserService blocks self-assignment of ADMIN role and redacts sensitive fields on public profiles")
    void testRoleEscalationBlockedAndPublicRedaction() {
        assertThatThrownBy(() -> userService.addRole(1L, Role.ADMIN))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("ADMIN");

        User sensitiveUser = User.builder()
                .id(9L)
                .fullName("Vikram S")
                .email("vikram@example.com")
                .phone("9999999999")
                .roles("COMMUTER")
                .kycStatus(KycStatus.VERIFIED)
                .kycDocUrl("/api/media/files/kyc/secret-id.png")
                .trustScore(88)
                .completedTripsCount(14)
                .build();
        when(userRepository.findById(9L)).thenReturn(Optional.of(sensitiveUser));

        UserDto publicProfile = userService.getPublicUserProfile(9L);
        assertThat(publicProfile.getEmail()).isNull();
        assertThat(publicProfile.getKycDocUrl()).isNull();
        assertThat(publicProfile.getFullName()).isEqualTo("Vikram S");
        assertThat(publicProfile.getTrustScore()).isEqualTo(88);
    }

    @Test
    @DisplayName("TrustService populates eligibility, starter limits, and badge levels accurately")
    void testTrustStatusMetadata() {
        User starter = User.builder()
                .id(3L)
                .fullName("Starter")
                .roles("COMMUTER")
                .kycStatus(KycStatus.VERIFIED)
                .trustScore(60)
                .completedTripsCount(2)
                .build();
        when(userRepository.findById(3L)).thenReturn(Optional.of(starter));

        TrustStatusDto status = trustService.getTrustStatus(3L);
        assertThat(status.isCanAcceptOrders()).isTrue();
        assertThat(status.isUnrestricted()).isFalse();
        assertThat(status.getBadgeLevel()).isEqualTo("STARTER");
        assertThat(status.getMaxAllowedOrderAmount()).isEqualByComparingTo("500.00");
        assertThat(status.getRestrictionReason()).contains("500.00");
    }

    @Test
    @DisplayName("GeometryUtils calculates realistic point-to-LineString distance in meters")
    void testPointToRouteDistanceMeters() {
        LineString route = GeometryUtils.createLineString(List.of(
                new Coordinate(77.6000, 12.9700),
                new Coordinate(77.6400, 12.9700)
        ));
        Point nearRoute = GeometryUtils.createPoint(77.6200, 12.9745); // ~500m north
        double meters = GeometryUtils.distanceToLineStringMeters(nearRoute, route);
        assertThat(meters).isBetween(400.0, 600.0);
    }
}
