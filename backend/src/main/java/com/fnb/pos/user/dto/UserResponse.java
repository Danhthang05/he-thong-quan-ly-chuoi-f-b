package com.fnb.pos.user.dto;

import com.fnb.pos.user.entity.Role;

import java.time.Instant;

public record UserResponse(
        Long id,
        Long branchId,
        String branchCode,
        String branchName,
        String username,
        String email,
        String fullName,
        Role role,
        boolean active,
        Instant createdAt
) {
}
