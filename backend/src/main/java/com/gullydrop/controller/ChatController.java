package com.gullydrop.controller;

import com.gullydrop.dto.chat.ChatMessageDto;
import com.gullydrop.dto.chat.SendMessageRequest;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.ChatService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @GetMapping("/{orderId}/chat")
    public ResponseEntity<List<ChatMessageDto>> getOrderMessages(
            @PathVariable Long orderId,
            @AuthenticationPrincipal UserPrincipal currentUser) {
        List<ChatMessageDto> messages = chatService.getOrderMessages(orderId, currentUser.getId());
        return ResponseEntity.ok(messages);
    }

    @PostMapping("/{orderId}/chat")
    public ResponseEntity<ChatMessageDto> sendMessage(
            @PathVariable Long orderId,
            @Valid @RequestBody SendMessageRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser) {
        ChatMessageDto message = chatService.sendMessage(orderId, currentUser.getId(), request.getMessageText());
        return ResponseEntity.ok(message);
    }

    @MessageMapping("/chat/send")
    public void handleWebSocketChatMessage(@Payload SendMessageRequest request) {
        // Fallback STOMP message handler if client sends over socket
        if (request != null && request.getOrderId() != null) {
            // Note: STOMP messages can be dispatched; REST is the primary authenticated transport
            logWebSocketInbound(request);
        }
    }

    private void logWebSocketInbound(SendMessageRequest request) {
        org.slf4j.LoggerFactory.getLogger(ChatController.class)
                .debug("Received inbound STOMP chat message for order {}", request.getOrderId());
    }
}
