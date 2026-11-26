package com.gullydrop.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gullydrop.dto.admin.AdminAnalyticsDto;
import com.gullydrop.dto.publicapi.DeliveryEstimateResponse;
import com.gullydrop.dto.wallet.TopUpRequest;
import com.gullydrop.dto.wallet.WalletDto;
import com.gullydrop.entity.User;
import com.gullydrop.enums.PackageTier;
import com.gullydrop.enums.Role;
import com.gullydrop.repository.OrderRepository;
import com.gullydrop.repository.UserRepository;
import com.gullydrop.security.CustomUserDetailsService;
import com.gullydrop.security.JwtTokenProvider;
import com.gullydrop.security.SecurityConfig;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.AdminService;
import com.gullydrop.service.DeliveryEstimateService;
import com.gullydrop.service.OrderService;
import com.gullydrop.service.ProductService;
import com.gullydrop.service.WalletService;
import com.gullydrop.service.storage.StorageService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {
        AdminController.class,
        OrderController.class,
        ProductController.class,
        PublicController.class,
        WalletController.class,
        MediaController.class
})
@Import(SecurityConfig.class)
@TestPropertySource(properties = {
        "gullydrop.demo.allow-self-topup=false",
        "gullydrop.security.rate-limit-auth-per-minute=45",
        "spring.flyway.enabled=false"
})
class ControllerSecurityWebTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @MockitoBean private JwtTokenProvider jwtTokenProvider;
    @MockitoBean private CustomUserDetailsService customUserDetailsService;
    @MockitoBean private AdminService adminService;
    @MockitoBean private OrderService orderService;
    @MockitoBean private ProductService productService;
    @MockitoBean private DeliveryEstimateService deliveryEstimateService;
    @MockitoBean private WalletService walletService;
    @MockitoBean private StorageService storageService;
    @MockitoBean private UserRepository userRepository;
    @MockitoBean private OrderRepository orderRepository;

    private final UserPrincipal buyerPrincipal = new UserPrincipal(
            10L, "buyer@gullydrop.com", "pw", Set.of(Role.BUYER), false,
            List.of(new SimpleGrantedAuthority("ROLE_BUYER")));

    private final UserPrincipal adminPrincipal = new UserPrincipal(
            1L, "admin@gullydrop.com", "pw", Set.of(Role.ADMIN), false,
            List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));

    @Test
    void publicCoverageAndProductListingsAllowAnonymousAndEmitSecurityHeaders() throws Exception {
        when(deliveryEstimateService.getDemoCoverageZones()).thenReturn(List.of());
        when(productService.getAvailableProducts()).thenReturn(List.of());

        mockMvc.perform(get("/api/public/coverage"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(jsonPath("$.success").value(true));

        mockMvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void buyerCannotAccessSellerProductsEndpointOrPrivateOrdersWithoutAuth() throws Exception {
        mockMvc.perform(get("/api/orders/buyer"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/products/seller"))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminEndpointsRejectBuyerWith403AndAllowAdmin() throws Exception {
        mockMvc.perform(get("/api/admin/analytics").with(user(buyerPrincipal)))
                .andExpect(status().isForbidden());

        when(adminService.getDashboardAnalytics()).thenReturn(AdminAnalyticsDto.builder()
                .totalUsers(4L)
                .totalOrders(3L)
                .build());

        mockMvc.perform(get("/api/admin/analytics").with(user(adminPrincipal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.totalUsers").value(4));
    }

    @Test
    void walletSelfTopUpDisabledForBuyerWhenDemoFlagFalseButPermittedForAdmin() throws Exception {
        TopUpRequest req = TopUpRequest.builder().amount(new BigDecimal("500.00")).build();

        mockMvc.perform(post("/api/wallet/topup")
                        .with(user(buyerPrincipal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.errorCode").value("UNAUTHORIZED"));

        when(walletService.topUp(1L, new BigDecimal("500.00"))).thenReturn(
                WalletDto.builder().userId(1L).availableBalance(new BigDecimal("1500.00")).build());

        mockMvc.perform(post("/api/wallet/topup")
                        .with(user(adminPrincipal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.availableBalance").value(1500.0));
    }

    @Test
    void privateKycMediaRequiresAuthenticationAndRejectsNonOwner() throws Exception {
        mockMvc.perform(get("/api/media/files/kyc/secret-id.png"))
                .andExpect(status().isForbidden());

        when(userRepository.findById(10L)).thenReturn(Optional.of(
                User.builder().id(10L).kycDocUrl("/api/media/files/kyc/own-id.png").build()));

        mockMvc.perform(get("/api/media/files/kyc/other-user-id.png").with(user(buyerPrincipal)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.errorCode").value("UNAUTHORIZED"));
    }

    @Test
    void invalidOrderCreationPayloadReturns400ValidationMap() throws Exception {
        DeliveryEstimateResponse ignored = DeliveryEstimateResponse.builder()
                .packageTier(PackageTier.BACKPACK)
                .build();
        assertNotNull(ignored);

        mockMvc.perform(post("/api/orders")
                        .with(user(buyerPrincipal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_FAILED"));
    }

    private static void assertNotNull(Object obj) {
        org.junit.jupiter.api.Assertions.assertNotNull(obj);
    }
}
