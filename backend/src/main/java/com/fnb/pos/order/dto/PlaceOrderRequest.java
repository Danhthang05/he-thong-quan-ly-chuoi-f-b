package com.fnb.pos.order.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record PlaceOrderRequest(
        @NotBlank(message = "idempotencyKey is required")
        @Size(max = 128)
        String idempotencyKey,

        @Size(max = 500)
        String note,

        @NotEmpty(message = "Order must contain at least one item")
        @Valid
        List<OrderItemInput> items
) {
}
