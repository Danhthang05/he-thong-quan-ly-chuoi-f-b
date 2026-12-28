package com.fnb.pos.auth.dto;

import com.fnb.pos.user.entity.Role;

public record LoginResponse(
        String accessToken,
        String tokenType,
        Long userId,
        String username,
        String fullName,
        Role role,
        Long branchId,
        String branchCode,
        String branchName
) {
}
