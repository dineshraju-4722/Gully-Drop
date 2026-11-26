package com.gullydrop.websocket;

import com.gullydrop.enums.Role;
import com.gullydrop.security.CustomUserDetailsService;
import com.gullydrop.security.JwtTokenProvider;
import com.gullydrop.security.UserPrincipal;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;

@Component
public class StompAuthChannelInterceptor implements ChannelInterceptor {

    private final JwtTokenProvider jwtTokenProvider;
    private final CustomUserDetailsService userDetailsService;

    public StompAuthChannelInterceptor(JwtTokenProvider jwtTokenProvider,
                                       CustomUserDetailsService userDetailsService) {
        this.jwtTokenProvider = jwtTokenProvider;
        this.userDetailsService = userDetailsService;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) {
            return message;
        }

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            String authHeader = accessor.getFirstNativeHeader("Authorization");
            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                String token = authHeader.substring(7).trim();
                if (jwtTokenProvider.validateToken(token)) {
                    String username = jwtTokenProvider.getUsernameFromToken(token);
                    UserPrincipal principal = (UserPrincipal) userDetailsService.loadUserByUsername(username);
                    if (!principal.isEnabled()) {
                        throw new AccessDeniedException("Account is suspended.");
                    }
                    UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                            principal, null, principal.getAuthorities());
                    accessor.setUser(auth);
                } else {
                    throw new AccessDeniedException("Invalid JWT token on STOMP CONNECT.");
                }
            } else {
                throw new AccessDeniedException("Missing Bearer authorization token on STOMP CONNECT.");
            }
        } else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
            String destination = accessor.getDestination();
            if (destination != null && destination.startsWith("/topic/notifications/")) {
                Object userObj = accessor.getUser();
                if (!(userObj instanceof UsernamePasswordAuthenticationToken auth)
                        || !(auth.getPrincipal() instanceof UserPrincipal principal)) {
                    throw new AccessDeniedException("Authentication required for notification subscription.");
                }
                String targetIdStr = destination.substring("/topic/notifications/".length());
                try {
                    long targetUserId = Long.parseLong(targetIdStr);
                    if (!principal.getId().equals(targetUserId) && !principal.getRoles().contains(Role.ADMIN)) {
                        throw new AccessDeniedException("Cannot subscribe to another user's notification topic.");
                    }
                } catch (NumberFormatException ex) {
                    throw new AccessDeniedException("Invalid notification destination.");
                }
            }
        }

        return message;
    }
}
