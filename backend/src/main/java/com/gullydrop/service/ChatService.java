package com.gullydrop.service;

import com.gullydrop.dto.chat.ChatMessageDto;
import com.gullydrop.entity.ChatMessage;
import com.gullydrop.entity.Order;
import com.gullydrop.entity.User;
import com.gullydrop.exception.BadRequestException;
import com.gullydrop.exception.ResourceNotFoundException;
import com.gullydrop.repository.ChatMessageRepository;
import com.gullydrop.repository.OrderRepository;
import com.gullydrop.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class ChatService {

    private static final Logger log = LoggerFactory.getLogger(ChatService.class);

    // Regex to detect and mask phone numbers (e.g. +91 9876543210, 98765-43210, etc.)
    private static final Pattern PHONE_PATTERN = Pattern.compile(
            "(?:\\+?\\d{1,3}[-\\s.]?)?\\(?\\d{3}\\)?[-\\s.]?\\d{3}[-\\s.]?\\d{4}"
    );

    private final ChatMessageRepository chatMessageRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public ChatService(
            ChatMessageRepository chatMessageRepository,
            OrderRepository orderRepository,
            UserRepository userRepository,
            @Autowired(required = false) SimpMessagingTemplate messagingTemplate) {
        this.chatMessageRepository = chatMessageRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public ChatMessageDto sendMessage(Long orderId, Long senderId, String messageText) {
        if (messageText == null || messageText.trim().isEmpty()) {
            throw new BadRequestException("Message text cannot be empty");
        }

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", orderId));

        validateOrderParticipant(order, senderId);

        User sender = userRepository.findById(senderId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", senderId));

        // Privacy protection: mask direct phone numbers in chat
        String sanitizedText = maskPhoneNumbers(messageText.trim());

        ChatMessage message = ChatMessage.builder()
                .order(order)
                .sender(sender)
                .messageText(sanitizedText)
                .build();

        ChatMessage saved = chatMessageRepository.save(message);

        ChatMessageDto dto = mapToDto(saved);

        // Broadcast to order chat topic
        if (messagingTemplate != null) {
            try {
                messagingTemplate.convertAndSend("/topic/chat/order/" + orderId, dto);
            } catch (Exception ex) {
                log.warn("Failed to broadcast chat message to WebSocket: {}", ex.getMessage());
            }
        }

        return dto;
    }

    @Transactional(readOnly = true)
    public List<ChatMessageDto> getOrderMessages(Long orderId, Long requesterId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", orderId));

        validateOrderParticipant(order, requesterId);

        return chatMessageRepository.findByOrderIdOrderByCreatedAtAsc(orderId)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    private void validateOrderParticipant(Order order, Long userId) {
        boolean isBuyer = order.getBuyer().getId().equals(userId);
        boolean isSeller = order.getSeller().getId().equals(userId);
        boolean isCommuter = order.getCommuter() != null && order.getCommuter().getId().equals(userId);

        if (!isBuyer && !isSeller && !isCommuter) {
            throw new SecurityException("User " + userId + " is not an authorized participant of order " + order.getId());
        }
    }

    public String maskPhoneNumbers(String text) {
        if (text == null) return null;
        return PHONE_PATTERN.matcher(text).replaceAll("[PHONE MASKED]");
    }

    private ChatMessageDto mapToDto(ChatMessage message) {
        return ChatMessageDto.builder()
                .id(message.getId())
                .orderId(message.getOrder().getId())
                .senderId(message.getSender().getId())
                .senderName(message.getSender().getFullName())
                .messageText(message.getMessageText())
                .createdAt(message.getCreatedAt())
                .build();
    }
}
