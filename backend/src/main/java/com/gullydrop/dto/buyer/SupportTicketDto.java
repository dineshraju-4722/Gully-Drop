package com.gullydrop.dto.buyer;

import com.gullydrop.entity.SupportTicket;
import com.gullydrop.enums.TicketStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SupportTicketDto {
    private Long id;
    private Long userId;
    private String userName;
    private Long orderId;
    private String category;
    private String subject;
    private String description;
    private TicketStatus status;
    private String resolutionNote;
    private Instant createdAt;
    private Instant updatedAt;

    public static SupportTicketDto fromEntity(SupportTicket ticket) {
        return SupportTicketDto.builder()
                .id(ticket.getId())
                .userId(ticket.getUser().getId())
                .userName(ticket.getUser().getFullName())
                .orderId(ticket.getOrder() != null ? ticket.getOrder().getId() : null)
                .category(ticket.getCategory())
                .subject(ticket.getSubject())
                .description(ticket.getDescription())
                .status(ticket.getStatus())
                .resolutionNote(ticket.getResolutionNote())
                .createdAt(ticket.getCreatedAt())
                .updatedAt(ticket.getUpdatedAt())
                .build();
    }
}
