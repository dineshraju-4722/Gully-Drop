package com.gullydrop.dto.notification;

import com.gullydrop.entity.NotificationPreference;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationPreferenceDto {
    private Boolean orderUpdates;
    private Boolean escrowAlerts;
    private Boolean marketingUpdates;

    public static NotificationPreferenceDto fromEntity(NotificationPreference pref) {
        return NotificationPreferenceDto.builder()
                .orderUpdates(Boolean.TRUE.equals(pref.getOrderUpdates()))
                .escrowAlerts(Boolean.TRUE.equals(pref.getEscrowAlerts()))
                .marketingUpdates(Boolean.TRUE.equals(pref.getMarketingUpdates()))
                .build();
    }
}
