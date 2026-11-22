package com.gullydrop.dto.user;

import com.gullydrop.enums.Role;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AddRoleRequest {

    @NotNull(message = "Role is required")
    private Role role;
}
