package com.gullydrop.controller;

import com.gullydrop.dto.chat.ChatMessageDto;
import com.gullydrop.dto.common.ApiResponse;
import com.gullydrop.exception.GlobalExceptionHandler;
import com.gullydrop.security.UserPrincipal;
import com.gullydrop.service.ChatService;
import com.gullydrop.service.storage.StorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
import java.util.List;
import java.util.Set;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class ApiContractStandardizationTest {

    @Mock
    private ChatService chatService;

    @Mock
    private StorageService storageService;

    private MockMvc chatMockMvc;
    private MockMvc mediaMockMvc;
    private UserPrincipal principal;

    @BeforeEach
    void setUp() {
        principal = new UserPrincipal(
                1L,
                "buyer@gullydrop.com",
                "pw",
                Set.of(com.gullydrop.enums.Role.BUYER),
                List.of(new SimpleGrantedAuthority("ROLE_BUYER"))
        );
        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                principal, null, principal.getAuthorities());
        SecurityContextHolder.getContext().setAuthentication(auth);

        chatMockMvc = MockMvcBuilders.standaloneSetup(new ChatController(chatService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .setCustomArgumentResolvers(new AuthenticationPrincipalArgumentResolver())
                .build();

        mediaMockMvc = MockMvcBuilders.standaloneSetup(new MediaController(storageService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @org.junit.jupiter.api.AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("ChatController returns standardized ApiResponse envelope and maps SecurityException to 403")
    void testChatApiEnvelopeAndForbiddenMapping() throws Exception {
        ChatMessageDto dto = ChatMessageDto.builder()
                .id(10L)
                .orderId(5L)
                .senderId(1L)
                .senderName("Rahul Buyer")
                .messageText("On my way")
                .createdAt(Instant.now())
                .build();
        when(chatService.getOrderMessages(5L, 1L)).thenReturn(List.of(dto));

        chatMockMvc.perform(get("/api/orders/5/chat"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].messageText").value("On my way"));

        when(chatService.getOrderMessages(99L, 1L)).thenThrow(new SecurityException("Unauthorized participant"));

        chatMockMvc.perform(get("/api/orders/99/chat"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errorCode").value("FORBIDDEN"));
    }

    @Test
    @DisplayName("MediaController returns standardized ApiResponse envelope on file upload")
    void testMediaUploadApiEnvelope() throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "proof.png", MediaType.IMAGE_PNG_VALUE, "img".getBytes());
        when(storageService.storeFile(any(), eq("proofs"))).thenReturn("/api/media/files/proofs/abc.png");

        mediaMockMvc.perform(multipart("/api/media/upload").file(file).param("subfolder", "proofs"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.fileUrl").value("/api/media/files/proofs/abc.png"));
    }

    @Test
    @DisplayName("GlobalExceptionHandler maps optimistic lock failure to HTTP 409 CONFLICT")
    void testOptimisticLockConflictResponse() throws Exception {
        when(chatService.getOrderMessages(7L, 1L)).thenThrow(new OptimisticLockingFailureException("version mismatch"));

        chatMockMvc.perform(get("/api/orders/7/chat"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errorCode").value("CONFLICT"));
    }

    @Test
    @DisplayName("GlobalExceptionHandler maps LockedException for suspended accounts to HTTP 423 ACCOUNT_SUSPENDED")
    void testSuspendedAccountLockedExceptionResponse() throws Exception {
        when(chatService.getOrderMessages(8L, 1L)).thenThrow(new LockedException("User account is locked"));

        chatMockMvc.perform(get("/api/orders/8/chat"))
                .andExpect(status().isLocked())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errorCode").value("ACCOUNT_SUSPENDED"));
    }
}
