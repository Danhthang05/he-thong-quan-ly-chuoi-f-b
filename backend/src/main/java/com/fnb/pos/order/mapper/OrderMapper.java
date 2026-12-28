package com.fnb.pos.order.mapper;

import com.fnb.pos.order.dto.OrderItemResponse;
import com.fnb.pos.order.dto.OrderResponse;
import com.fnb.pos.order.entity.Order;
import com.fnb.pos.order.entity.OrderItem;
import com.fnb.pos.order.entity.OrderStatus;

import java.util.List;

public final class OrderMapper {

    private OrderMapper() {
    }

    public static OrderResponse toResponse(Order order) {
        List<OrderItemResponse> items = order.getItems().stream()
                .map(OrderMapper::toItemResponse)
                .toList();

        long totalAmount = order.getItems().stream()
                .filter(i -> i.getItemStatus() != OrderStatus.CANCELLED)
                .mapToLong(OrderItem::getLineTotal)
                .sum();

        return new OrderResponse(
                order.getId(),
                order.getSession().getId(),
                order.getBranch().getId(),
                order.getSession().getTable().getId(),
                order.getSession().getTable().getTableCode(),
                order.getSession().getTable().getTableName(),
                order.getOrderNumber(),
                order.getStatus(),
                order.getNote(),
                totalAmount,
                items,
                order.getCreatedAt(),
                order.getUpdatedAt()
        );
    }

    public static OrderItemResponse toItemResponse(OrderItem item) {
        return new OrderItemResponse(
                item.getId(),
                item.getMenuItem().getId(),
                item.getItemNameSnapshot(),
                item.getQuantity(),
                item.getUnitPrice(),
                item.getSelectedOptions() == null ? List.of() : List.copyOf(item.getSelectedOptions()),
                item.getOptionsPrice(),
                item.getLineTotal(),
                item.getItemStatus(),
                item.getNote(),
                item.getCreatedAt()
        );
    }
}
