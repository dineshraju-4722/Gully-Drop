package com.gullydrop.entity;

import com.gullydrop.enums.KycStatus;
import com.gullydrop.enums.Role;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "full_name", nullable = false, length = 100)
    private String fullName;

    @Column(nullable = false, unique = true, length = 150)
    private String email;

    @Column(nullable = false, length = 20)
    private String phone;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(nullable = false, length = 100)
    private String roles;

    @Enumerated(EnumType.STRING)
    @Column(name = "kyc_status", nullable = false, length = 20)
    @Builder.Default
    private KycStatus kycStatus = KycStatus.UNVERIFIED;

    @Column(name = "kyc_doc_url")
    private String kycDocUrl;

    @Column(name = "trust_score", nullable = false)
    @Builder.Default
    private Integer trustScore = 50;

    @Column(name = "completed_trips_count", nullable = false)
    @Builder.Default
    private Integer completedTripsCount = 0;

    @Column(name = "is_suspended", nullable = false)
    @Builder.Default
    private Boolean isSuspended = false;

    @Column(name = "suspension_reason", length = 500)
    private String suspensionReason;

    @Column(name = "kyc_rejection_reason", length = 500)
    private String kycRejectionReason;

    @Column(name = "avatar_url", length = 500)
    private String avatarUrl;

    @Column(length = 300)
    private String bio;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = Instant.now();
        updatedAt = Instant.now();
        if (roles == null || roles.isBlank()) {
            roles = Role.BUYER.name();
        }
        if (isSuspended == null) {
            isSuspended = false;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }

    public Set<Role> getRoleSet() {
        if (roles == null || roles.isBlank()) {
            return new HashSet<>();
        }
        return Arrays.stream(roles.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .map(Role::valueOf)
                .collect(Collectors.toSet());
    }

    public void setRoleSet(Set<Role> roleSet) {
        if (roleSet == null || roleSet.isEmpty()) {
            this.roles = Role.BUYER.name();
        } else {
            this.roles = roleSet.stream().map(Role::name).collect(Collectors.joining(","));
        }
    }

    public boolean hasRole(Role role) {
        return getRoleSet().contains(role);
    }

    public void addRole(Role role) {
        if (role == null) return;
        Set<Role> updated = getRoleSet();
        if (updated.add(role)) {
            setRoleSet(updated);
        }
    }
}
