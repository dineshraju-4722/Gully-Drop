package com.gullydrop.dto.commuter;

import com.gullydrop.entity.DeliveryIssue;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DeliveryIssueDto {
    private Long id;
    private Long orderId;
    private Long reporterId;
    private String reporterName;
    private String issueType;
    private String severity;
    private String notes;
    private String status;
    private Instant createdAt;

    public static DeliveryIssueDto fromEntity(DeliveryIssue issue) {
        return DeliveryIssueDto.builder()
                .id(issue.getId())
                .orderId(issue.getOrder().getId())
                .reporterId(issue.getReporter().getId())
                .reporterName(issue.getReporter().getFullName())
                .issueType(issue.getIssueType())
                .severity(issue.getSeverity())
                .notes(issue.getNotes())
                .status(issue.getStatus())
                .createdAt(issue.getCreatedAt())
                .build();
    }
}
