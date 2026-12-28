package com.fnb.pos.order.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record OrderItemInput(
        @NotNull(message = "menuItemId is required")
        Long menuItemId,

        @Min(value = 1, message = "Quantity must be at least 1")
        @Max(value = 99, message = "Quantity must be at most 99")
        int quantity,

        @Valid
        List<SelectedOptionInput> selectedOptions,

        @Size(max = 300, message = "Note must be at most 300 characters")
        String note
) {
}
