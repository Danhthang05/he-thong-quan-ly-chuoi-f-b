package com.fnb.pos.auth.dto;

import com.fnb.pos.user.entity.Role;

import java.util.List;

public record LoginResponse(
        String accessToken,
        String tokenType,
        Long userId,
        String username,
        String fullName,
        Role role,
        Long branchId,
        String branchCode,
        String branchName,
        List<String> permissions
) {
}
