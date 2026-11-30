package com.gullydrop.service;

import com.gullydrop.dto.notification.NotificationDto;
import com.gullydrop.dto.notification.NotificationPreferenceDto;
import com.gullydrop.entity.Notification;
import com.gullydrop.entity.NotificationPreference;
import com.gullydrop.entity.User;
import com.gullydrop.exception.ResourceNotFoundException;
import com.gullydrop.repository.NotificationPreferenceRepository;
import com.gullydrop.repository.NotificationRepository;
import com.gullydrop.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository notificationRepository;
    private final NotificationPreferenceRepository preferenceRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public NotificationService(NotificationRepository notificationRepository,
                               NotificationPreferenceRepository preferenceRepository,
                               UserRepository userRepository,
                               SimpMessagingTemplate messagingTemplate) {
        this.notificationRepository = notificationRepository;
        this.preferenceRepository = preferenceRepository;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public NotificationDto createAndDispatch(Long userId, String type, String title, String message, String linkUrl) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));

        NotificationPreference prefs = getOrCreatePreferenceEntity(userId);
        if ("ORDER_UPDATE".equals(type) && Boolean.FALSE.equals(prefs.getOrderUpdates())) {
            return null;
        }
        if ("ESCROW_EVENT".equals(type) && Boolean.FALSE.equals(prefs.getEscrowAlerts())) {
            return null;
        }

        Notification saved = notificationRepository.save(Notification.builder()
                .user(user)
                .type(type)
                .title(title)
                .message(message)
                .linkUrl(linkUrl)
                .isRead(false)
                .build());

        NotificationDto dto = NotificationDto.fromEntity(saved);
        if (messagingTemplate != null) {
            messagingTemplate.convertAndSend("/topic/notifications/" + userId, dto);
        }
        return dto;
    }

    /**
     * Dispatches a persistent notification + real-time STOMP alert without breaking core workflow transactions.
     */
    public void dispatchSafely(Long userId, String type, String title, String message, String linkUrl) {
        if (userId == null) {
            return;
        }
        try {
            createAndDispatch(userId, type, title, message, linkUrl);
        } catch (Exception ex) {
            log.warn("Failed to dispatch notification to user {}: {}", userId, ex.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<NotificationDto> getUserNotifications(Long userId) {
        return notificationRepository.findTop50ByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(NotificationDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUserIdAndIsReadFalse(userId);
    }

    @Transactional
    public NotificationDto markAsRead(Long userId, Long notificationId) {
        Notification notification = notificationRepository.findByIdAndUserId(notificationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found: " + notificationId));
        notification.setIsRead(true);
        return NotificationDto.fromEntity(notificationRepository.save(notification));
    }

    @Transactional
    public void markAllAsRead(Long userId) {
        List<Notification> unread = notificationRepository.findByUserIdAndIsReadFalse(userId);
        unread.forEach(n -> n.setIsRead(true));
        notificationRepository.saveAll(unread);
    }

    @Transactional
    public NotificationPreferenceDto getPreferences(Long userId) {
        return NotificationPreferenceDto.fromEntity(getOrCreatePreferenceEntity(userId));
    }

    @Transactional
    public NotificationPreferenceDto updatePreferences(Long userId, NotificationPreferenceDto request) {
        NotificationPreference pref = getOrCreatePreferenceEntity(userId);
        if (request.getOrderUpdates() != null) pref.setOrderUpdates(request.getOrderUpdates());
        if (request.getEscrowAlerts() != null) pref.setEscrowAlerts(request.getEscrowAlerts());
        if (request.getMarketingUpdates() != null) pref.setMarketingUpdates(request.getMarketingUpdates());
        return NotificationPreferenceDto.fromEntity(preferenceRepository.save(pref));
    }

    private NotificationPreference getOrCreatePreferenceEntity(Long userId) {
        return preferenceRepository.findById(userId)
                .orElseGet(() -> preferenceRepository.save(NotificationPreference.builder()
                        .userId(userId)
                        .orderUpdates(true)
                        .escrowAlerts(true)
                        .marketingUpdates(false)
                        .build()));
    }
}
