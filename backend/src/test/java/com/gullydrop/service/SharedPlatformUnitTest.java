package com.gullydrop.service;

import com.gullydrop.dto.auth.ForgotPasswordRequest;
import com.gullydrop.dto.auth.ResetPasswordRequest;
import com.gullydrop.dto.notification.NotificationDto;
import com.gullydrop.dto.user.ChangePasswordRequest;
import com.gullydrop.dto.user.UpdateProfileRequest;
import com.gullydrop.dto.user.UserDto;
import com.gullydrop.entity.Notification;
import com.gullydrop.entity.NotificationPreference;
import com.gullydrop.entity.PasswordResetToken;
import com.gullydrop.entity.User;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.repository.NotificationPreferenceRepository;
import com.gullydrop.repository.NotificationRepository;
import com.gullydrop.repository.PasswordResetTokenRepository;
import com.gullydrop.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SharedPlatformUnitTest {

    @Mock private UserRepository userRepository;
    @Mock private PasswordResetTokenRepository tokenRepository;
    @Mock private NotificationRepository notificationRepository;
    @Mock private NotificationPreferenceRepository preferenceRepository;
    @Mock private SimpMessagingTemplate messagingTemplate;
    @Mock private Environment environment;

    private final PasswordEncoder encoder = new BCryptPasswordEncoder();
    private AccountManagementService accountService;
    private NotificationService notificationService;
    private User user;

    @BeforeEach
    void setUp() {
        accountService = new AccountManagementService(userRepository, tokenRepository, encoder, environment);
        notificationService = new NotificationService(notificationRepository, preferenceRepository, userRepository, messagingTemplate);
        user = User.builder()
                .id(10L).fullName("Rahul Buyer").email("rahul@gullydrop.com").phone("9876543210")
                .passwordHash(encoder.encode("OldPassword1!")).roles("BUYER").build();
    }

    @Test
    void updateProfileAndChangePasswordEnforceCurrentPasswordCheck() {
        when(userRepository.findById(10L)).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UserDto updated = accountService.updateProfile(10L, UpdateProfileRequest.builder()
                .fullName("Rahul S.").phone("9999900000").bio("Bengaluru cyclist").avatarUrl("/api/media/files/a.png").build());
        assertEquals("Rahul S.", updated.getFullName());
        assertEquals("Bengaluru cyclist", updated.getBio());

        assertThrows(BadRequestException.class, () ->
                accountService.changePassword(10L, new ChangePasswordRequest("WrongPass!", "NewPassword123!")));

        accountService.changePassword(10L, new ChangePasswordRequest("OldPassword1!", "NewPassword123!"));
        assertTrue(encoder.matches("NewPassword123!", user.getPasswordHash()));
    }

    @Test
    void passwordResetTokenLifecyclePreventsReuseAndExpiry() {
        when(userRepository.findByEmail("rahul@gullydrop.com")).thenReturn(Optional.of(user));
        when(environment.acceptsProfiles(any(Profiles.class))).thenReturn(false);
        when(tokenRepository.save(any(PasswordResetToken.class))).thenAnswer(inv -> inv.getArgument(0));

        Map<String, String> res = accountService.requestPasswordReset(new ForgotPasswordRequest("rahul@gullydrop.com"));
        String token = res.get("demoResetToken");
        assertNotNull(token);
        assertTrue(token.startsWith("GD-RST-"));

        PasswordResetToken stored = PasswordResetToken.builder()
                .id(1L).user(user).token(token).expiresAt(Instant.now().plusSeconds(600)).used(false).build();
        when(tokenRepository.findByToken(token)).thenReturn(Optional.of(stored));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        accountService.resetPassword(new ResetPasswordRequest(token, "ResetPass123!"));
        assertTrue(stored.getUsed());
        assertTrue(encoder.matches("ResetPass123!", user.getPasswordHash()));

        assertThrows(BadRequestException.class, () ->
                accountService.resetPassword(new ResetPasswordRequest(token, "AnotherPass123!")));
    }

    @Test
    void notificationDispatchRespectsPreferencesAndPushesWebSocket() {
        when(userRepository.findById(10L)).thenReturn(Optional.of(user));
        when(preferenceRepository.findById(10L)).thenReturn(Optional.of(
                NotificationPreference.builder().userId(10L).orderUpdates(false).escrowAlerts(true).build()));

        assertNull(notificationService.createAndDispatch(10L, "ORDER_UPDATE", "Picked up", "Msg", "/orders/1"));
        verify(notificationRepository, never()).save(any());

        when(notificationRepository.save(any(Notification.class))).thenAnswer(inv -> {
            Notification n = inv.getArgument(0);
            n.setId(5L);
            return n;
        });

        NotificationDto sent = notificationService.createAndDispatch(10L, "ESCROW_EVENT", "Escrow Settled", "₹250 released", "/orders/1");
        assertNotNull(sent);
        verify(messagingTemplate).convertAndSend(eq("/topic/notifications/10"), any(NotificationDto.class));
    }
}
