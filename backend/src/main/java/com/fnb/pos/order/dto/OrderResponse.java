package com.fnb.pos.order.dto;

import com.fnb.pos.order.entity.OrderStatus;

import java.time.Instant;
import java.util.List;

public record OrderResponse(
        Long id,
        Long sessionId,
        Long branchId,
        Long tableId,
        String tableCode,
        String tableName,
        String orderNumber,
        OrderStatus status,
        String note,
        long totalAmount,
        List<OrderItemResponse> items,
        Instant createdAt,
        Instant updatedAt
) {
}
