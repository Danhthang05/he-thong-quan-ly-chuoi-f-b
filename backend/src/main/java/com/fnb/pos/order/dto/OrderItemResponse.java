package com.fnb.pos.order.dto;

import com.fnb.pos.order.entity.OrderStatus;
import com.fnb.pos.order.entity.SelectedOption;

import java.time.Instant;
import java.util.List;

public record OrderItemResponse(
        Long id,
        Long menuItemId,
        String itemName,
        int quantity,
        long unitPrice,
        List<SelectedOption> selectedOptions,
        long optionsPrice,
        long lineTotal,
        OrderStatus itemStatus,
        String note,
        Instant createdAt
) {
}
