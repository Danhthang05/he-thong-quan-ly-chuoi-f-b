package com.fnb.pos.table.dto;

import com.fnb.pos.table.entity.TableStatus;

import java.time.Instant;

public record DiningTableResponse(
        Long id,
        Long branchId,
        String branchCode,
        String tableCode,
        String tableName,
        int capacity,
        TableStatus status,
        String qrSecret,
        int qrVersion,
        String qrUrl,
        boolean active,
        Instant createdAt,
        Instant updatedAt
) {
}
