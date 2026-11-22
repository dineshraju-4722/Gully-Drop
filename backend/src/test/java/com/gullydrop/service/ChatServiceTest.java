package com.gullydrop.service;

import com.gullydrop.dto.chat.ChatMessageDto;
import com.gullydrop.entity.ChatMessage;
import com.gullydrop.entity.Order;
import com.gullydrop.entity.User;
import com.gullydrop.enums.OrderStatus;
import com.gullydrop.repository.ChatMessageRepository;
import com.gullydrop.repository.OrderRepository;
import com.gullydrop.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ChatServiceTest {

    @Mock
    private ChatMessageRepository chatMessageRepository;

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private SimpMessagingTemplate messagingTemplate;

    @InjectMocks
    private ChatService chatService;

    private User buyer;
    private User seller;
    private User commuter;
    private User stranger;
    private Order order;

    @BeforeEach
    void setUp() {
        buyer = User.builder().id(1L).fullName("Rahul Buyer").phone("9876500001").build();
        seller = User.builder().id(2L).fullName("Anita Seller").phone("9876500002").build();
        commuter = User.builder().id(3L).fullName("Vikram Commuter").phone("9876500003").build();
        stranger = User.builder().id(99L).fullName("Unknown Person").phone("9876500099").build();

        order = Order.builder()
                .id(100L)
                .buyer(buyer)
                .seller(seller)
                .commuter(commuter)
                .status(OrderStatus.IN_TRANSIT)
                .build();
    }

    @Test
    @DisplayName("Buyer can send message and phone number is masked")
    void testBuyerSendsMessageWithPhoneMasked() {
        when(orderRepository.findById(100L)).thenReturn(Optional.of(order));
        when(userRepository.findById(1L)).thenReturn(Optional.of(buyer));
        when(chatMessageRepository.save(any(ChatMessage.class))).thenAnswer(invocation -> {
            ChatMessage msg = invocation.getArgument(0);
            msg.setId(501L);
            return msg;
        });

        String rawText = "Hi, call me at 9876543210 or 800-555-0199 when you arrive";
        ChatMessageDto result = chatService.sendMessage(100L, 1L, rawText);

        assertThat(result).isNotNull();
        assertThat(result.getMessageText()).doesNotContain("9876543210");
        assertThat(result.getMessageText()).contains("[PHONE MASKED]");
        assertThat(result.getSenderName()).isEqualTo("Rahul Buyer");

        // Verify WebSocket broadcast
        ArgumentCaptor<ChatMessageDto> broadcastCaptor = ArgumentCaptor.forClass(ChatMessageDto.class);
        verify(messagingTemplate).convertAndSend(eq("/topic/chat/order/100"), broadcastCaptor.capture());
        assertThat(broadcastCaptor.getValue().getMessageText()).contains("[PHONE MASKED]");
    }

    @Test
    @DisplayName("Assigned commuter can send message")
    void testCommuterSendsMessage() {
        when(orderRepository.findById(100L)).thenReturn(Optional.of(order));
        when(userRepository.findById(3L)).thenReturn(Optional.of(commuter));
        when(chatMessageRepository.save(any(ChatMessage.class))).thenAnswer(invocation -> {
            ChatMessage msg = invocation.getArgument(0);
            msg.setId(502L);
            return msg;
        });

        ChatMessageDto result = chatService.sendMessage(100L, 3L, "I am reaching the pickup point in 5 minutes");

        assertThat(result.getMessageText()).isEqualTo("I am reaching the pickup point in 5 minutes");
        assertThat(result.getSenderName()).isEqualTo("Vikram Commuter");
    }

    @Test
    @DisplayName("Unauthorized user cannot send message")
    void testUnauthorizedUserCannotSendMessage() {
        when(orderRepository.findById(100L)).thenReturn(Optional.of(order));

        assertThatThrownBy(() -> chatService.sendMessage(100L, 99L, "Hey I want to join"))
                .isInstanceOf(SecurityException.class)
                .hasMessageContaining("not an authorized participant");

        verify(chatMessageRepository, never()).save(any());
    }

    @Test
    @DisplayName("Participant can retrieve order message history")
    void testGetOrderMessages() {
        when(orderRepository.findById(100L)).thenReturn(Optional.of(order));

        ChatMessage m1 = ChatMessage.builder()
                .id(1L)
                .order(order)
                .sender(buyer)
                .messageText("Is package ready?")
                .createdAt(Instant.now().minusSeconds(60))
                .build();
        ChatMessage m2 = ChatMessage.builder()
                .id(2L)
                .order(order)
                .sender(seller)
                .messageText("Yes, packed and waiting for commuter.")
                .createdAt(Instant.now())
                .build();

        when(chatMessageRepository.findByOrderIdOrderByCreatedAtAsc(100L)).thenReturn(List.of(m1, m2));

        List<ChatMessageDto> messages = chatService.getOrderMessages(100L, 1L);

        assertThat(messages).hasSize(2);
        assertThat(messages.get(0).getMessageText()).isEqualTo("Is package ready?");
        assertThat(messages.get(1).getMessageText()).isEqualTo("Yes, packed and waiting for commuter.");
    }
}
