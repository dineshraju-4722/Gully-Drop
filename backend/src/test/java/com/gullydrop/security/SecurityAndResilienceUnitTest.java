package com.gullydrop.security;

import com.gullydrop.controller.MediaController;
import com.gullydrop.entity.Order;
import com.gullydrop.entity.Product;
import com.gullydrop.entity.User;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.exception.UnauthorizedException;
import com.gullydrop.repository.OrderRepository;
import com.gullydrop.repository.ProductRepository;
import com.gullydrop.repository.UserRepository;
import com.gullydrop.service.EscrowService;
import com.gullydrop.service.OrderExpirationScheduler;
import com.gullydrop.service.storage.StorageService;
import com.gullydrop.websocket.StompAuthChannelInterceptor;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.slf4j.MDC;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.messaging.Message;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SecurityAndResilienceUnitTest {

    @Mock private CustomUserDetailsService customUserDetailsService;
    @Mock private OrderRepository orderRepository;
    @Mock private ProductRepository productRepository;
    @Mock private EscrowService escrowService;
    @Mock private StorageService storageService;
    @Mock private UserRepository userRepository;
    @Mock private Environment environment;

    @Test
    void rateLimitingFilterBlocksBurstOnAuthEndpoint() throws Exception {
        RateLimitingFilter filter = new RateLimitingFilter(2);
        MockFilterChain chain = new MockFilterChain();

        MockHttpServletRequest req1 = new MockHttpServletRequest("POST", "/api/auth/login");
        req1.setRemoteAddr("10.0.0.5");
        MockHttpServletResponse res1 = new MockHttpServletResponse();
        filter.doFilter(req1, res1, new MockFilterChain());
        assertEquals(200, res1.getStatus());

        MockHttpServletRequest req2 = new MockHttpServletRequest("POST", "/api/auth/login");
        req2.setRemoteAddr("10.0.0.5");
        MockHttpServletResponse res2 = new MockHttpServletResponse();
        filter.doFilter(req2, res2, new MockFilterChain());
        assertEquals(200, res2.getStatus());

        MockHttpServletRequest req3 = new MockHttpServletRequest("POST", "/api/auth/login");
        req3.setRemoteAddr("10.0.0.5");
        MockHttpServletResponse res3 = new MockHttpServletResponse();
        filter.doFilter(req3, res3, chain);
        assertEquals(429, res3.getStatus());
        assertTrue(res3.getContentAsString().contains("RATE_LIMIT_EXCEEDED"));
    }

    @Test
    void correlationIdFilterSetsResponseHeaderAndCleansMdc() throws Exception {
        CorrelationIdFilter filter = new CorrelationIdFilter();
        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/public/coverage");
        req.addHeader(CorrelationIdFilter.HEADER_NAME, "corr-abc-123");
        MockHttpServletResponse res = new MockHttpServletResponse();

        filter.doFilter(req, res, (r, s) -> assertEquals("corr-abc-123", MDC.get(CorrelationIdFilter.MDC_KEY)));
        assertEquals("corr-abc-123", res.getHeader(CorrelationIdFilter.HEADER_NAME));
        assertNull(MDC.get(CorrelationIdFilter.MDC_KEY));
    }

    @Test
    void stompChannelInterceptorEnforcesJwtAndPrivateNotificationTopics() {
        JwtTokenProvider tokenProvider = new JwtTokenProvider(
                "custom_test_signing_key_with_sufficient_length_256bits_123456!", 60000L);
        UserPrincipal owner = new UserPrincipal(10L, "owner@test.com", "pwd",
                Set.of(com.gullydrop.enums.Role.BUYER), false, List.of(new SimpleGrantedAuthority("ROLE_BUYER")));
        String validToken = tokenProvider.generateToken(owner);

        when(customUserDetailsService.loadUserByUsername("owner@test.com")).thenReturn(owner);

        StompAuthChannelInterceptor interceptor = new StompAuthChannelInterceptor(tokenProvider, customUserDetailsService);

        StompHeaderAccessor unauthConnect = StompHeaderAccessor.create(StompCommand.CONNECT);
        assertThrows(AccessDeniedException.class, () ->
                interceptor.preSend(MessageBuilder.createMessage(new byte[0], unauthConnect.getMessageHeaders()), null));

        StompHeaderAccessor authConnect = StompHeaderAccessor.create(StompCommand.CONNECT);
        authConnect.setNativeHeader("Authorization", "Bearer " + validToken);
        authConnect.setLeaveMutable(true);
        Message<?> connected = interceptor.preSend(MessageBuilder.createMessage(new byte[0], authConnect.getMessageHeaders()), null);
        assertNotNull(StompHeaderAccessor.wrap(connected).getUser());

        StompHeaderAccessor hijackSub = StompHeaderAccessor.create(StompCommand.SUBSCRIBE);
        hijackSub.setUser(StompHeaderAccessor.wrap(connected).getUser());
        hijackSub.setDestination("/topic/notifications/99");
        assertThrows(AccessDeniedException.class, () ->
                interceptor.preSend(MessageBuilder.createMessage(new byte[0], hijackSub.getMessageHeaders()), null));
    }

    @Test
    void productionProfileRejectsDefaultJwtSecret() {
        JwtTokenProvider provider = new JwtTokenProvider(
                "gullydrop_super_secure_jwt_secret_key_minimum_256_bits_length_required_here!", 60000L);
        provider.setEnvironment(environment);
        when(environment.acceptsProfiles(any(Profiles.class))).thenReturn(true);

        assertThrows(IllegalStateException.class, provider::validateProductionSecret);
    }

    @Test
    void privateMediaEnforcesKycOwnershipAndOrderParticipants() {
        MediaController controller = new MediaController(storageService);
        controller.setRepositories(userRepository, orderRepository);

        UserPrincipal stranger = new UserPrincipal(99L, "stranger@test.com", "pwd",
                Set.of(com.gullydrop.enums.Role.BUYER), false, List.of(new SimpleGrantedAuthority("ROLE_BUYER")));

        assertThrows(UnauthorizedException.class, () -> controller.serveFile(null, "kyc", "secret-doc.png"));

        User realUser = User.builder().id(99L).kycDocUrl("/api/media/files/kyc/own-id.png").build();
        when(userRepository.findById(99L)).thenReturn(Optional.of(realUser));

        assertThrows(UnauthorizedException.class, () -> controller.serveFile(stranger, "kyc", "other-id.png"));
    }

    @Test
    void orderExpirationSchedulerRefundsStaleCreatedOrdersAndRestoresStock() {
        Product p = Product.builder().id(5L).title("Coffee").stockQuantity(0).isAvailable(false).build();
        Order stale = Order.builder().id(42L).product(p).quantity(2).status(OrderStatus.CREATED).build();

        when(orderRepository.findByStatusAndCreatedAtBefore(eq(OrderStatus.CREATED), any())).thenReturn(List.of(stale));

        OrderExpirationScheduler scheduler = new OrderExpirationScheduler(orderRepository, productRepository, escrowService, 24);
        int expired = scheduler.expireUnmatchedOrders();

        assertEquals(1, expired);
        verify(escrowService).refundOrderPayment(42L);
        assertEquals(2, p.getStockQuantity());
        assertTrue(p.getIsAvailable());
    }
}
