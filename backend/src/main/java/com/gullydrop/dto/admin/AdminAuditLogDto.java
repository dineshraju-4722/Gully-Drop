package com.gullydrop.dto.admin;

import com.gullydrop.entity.AdminAuditLog;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminAuditLogDto {
    private Long id;
    private Long adminId;
    private String adminName;
    private String actionType;
    private String targetEntity;
    private Long targetId;
    private String details;
    private Instant createdAt;

    public static AdminAuditLogDto fromEntity(AdminAuditLog log) {
        return AdminAuditLogDto.builder()
                .id(log.getId())
                .adminId(log.getAdmin().getId())
                .adminName(log.getAdmin().getFullName())
                .actionType(log.getActionType())
                .targetEntity(log.getTargetEntity())
                .targetId(log.getTargetId())
                .details(log.getDetails())
                .createdAt(log.getCreatedAt())
                .build();
    }
}
