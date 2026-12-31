package com.fnb.pos.user.dto;

import com.fnb.pos.user.entity.Role;
import jakarta.validation.constraints.NotNull;

public record UpdateUserRoleRequest(
        @NotNull(message = "role is required")
        Role role,
        Long branchId
) {
}
