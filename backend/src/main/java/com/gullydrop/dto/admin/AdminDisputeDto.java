package com.gullydrop.dto.admin;

import com.gullydrop.entity.Dispute;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminDisputeDto {
    private Long id;
    private Long orderId;
    private String productTitle;
    private Long openedById;
    private String openedByName;
    private String reason;
    private String description;
    private String status;
    private String resolutionNote;
    private String resolvedByName;
    private Instant createdAt;
    private Instant updatedAt;

    public static AdminDisputeDto fromEntity(Dispute d) {
        return AdminDisputeDto.builder()
                .id(d.getId())
                .orderId(d.getOrder().getId())
                .productTitle(d.getOrder().getProduct().getTitle())
                .openedById(d.getOpenedBy().getId())
                .openedByName(d.getOpenedBy().getFullName())
                .reason(d.getReason())
                .description(d.getDescription())
                .status(d.getStatus())
                .resolutionNote(d.getResolutionNote())
                .resolvedByName(d.getResolvedBy() != null ? d.getResolvedBy().getFullName() : null)
                .createdAt(d.getCreatedAt())
                .updatedAt(d.getUpdatedAt())
                .build();
    }
}
