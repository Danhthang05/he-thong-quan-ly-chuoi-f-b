package com.fnb.pos.session.dto;

import com.fnb.pos.order.dto.OrderResponse;
import com.fnb.pos.session.entity.SessionStatus;

import java.time.Instant;
import java.util.List;

public record SessionResponse(
        Long id,
        Long tableId,
        String tableCode,
        String tableName,
        Long branchId,
        String branchCode,
        String branchName,
        String sessionToken,
        int guestCount,
        SessionStatus status,
        Instant openedAt,
        Instant expiresAt,
        Instant closedAt,
        long runningTotal,
        List<OrderResponse> orders
) {
}
