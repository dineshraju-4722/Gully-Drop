package com.gullydrop.dto.admin;

import com.gullydrop.entity.PlatformSetting;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PlatformSettingDto {
    private String settingKey;
    private String settingValue;
    private String description;
    private Instant updatedAt;

    public static PlatformSettingDto fromEntity(PlatformSetting s) {
        return PlatformSettingDto.builder()
                .settingKey(s.getSettingKey())
                .settingValue(s.getSettingValue())
                .description(s.getDescription())
                .updatedAt(s.getUpdatedAt())
                .build();
    }
}
