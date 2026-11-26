package com.gullydrop.controller;

import com.gullydrop.dto.chat.ChatMessageDto;
import com.gullydrop.dto.chat.SendMessageRequest;
import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.ChatService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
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
    public ResponseEntity<ApiResponse<List<ChatMessageDto>>> getOrderMessages(
            @PathVariable Long orderId,
            @AuthenticationPrincipal UserPrincipal currentUser) {
        List<ChatMessageDto> messages = chatService.getOrderMessages(orderId, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success(messages, "Order chat messages retrieved"));
    }

    @PostMapping("/{orderId}/chat")
    public ResponseEntity<ApiResponse<ChatMessageDto>> sendMessage(
            @PathVariable Long orderId,
            @Valid @RequestBody SendMessageRequest request,
            @AuthenticationPrincipal UserPrincipal currentUser) {
        ChatMessageDto message = chatService.sendMessage(orderId, currentUser.getId(), request.getMessageText());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(message, "Message sent successfully"));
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
