package com.gullydrop.dto.user;

import com.gullydrop.entity.User;
import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.Role;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Set;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserDto {
    private Long id;
    private String fullName;
    private String email;
    private String phone;
    private Set<Role> roles;
    private KycStatus kycStatus;
    private String kycDocUrl;
    private Integer trustScore;
    private Integer completedTripsCount;
    private Boolean isSuspended;
    private String suspensionReason;
    private String kycRejectionReason;
    private String avatarUrl;
    private String bio;

    public static UserDto fromEntity(User user) {
        if (user == null) return null;
        return UserDto.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .roles(user.getRoleSet())
                .kycStatus(user.getKycStatus())
                .kycDocUrl(user.getKycDocUrl())
                .trustScore(user.getTrustScore())
                .completedTripsCount(user.getCompletedTripsCount())
                .isSuspended(Boolean.TRUE.equals(user.getIsSuspended()))
                .suspensionReason(user.getSuspensionReason())
                .kycRejectionReason(user.getKycRejectionReason())
                .avatarUrl(user.getAvatarUrl())
                .bio(user.getBio())
                .build();
    }

    public static UserDto fromPublicEntity(User user) {
        if (user == null) return null;
        return UserDto.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .roles(user.getRoleSet())
                .kycStatus(user.getKycStatus())
                .trustScore(user.getTrustScore())
                .completedTripsCount(user.getCompletedTripsCount())
                .avatarUrl(user.getAvatarUrl())
                .bio(user.getBio())
                .build();
    }
}
