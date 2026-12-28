package com.fnb.pos.branch.dto;

import java.time.Instant;

public record BranchResponse(
        Long id,
        String code,
        String name,
        String address,
        String phone,
        boolean active,
        Instant createdAt,
        Instant updatedAt
) {
}
