package com.fnb.pos.menu.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record UpsertBranchMenuItemRequest(
        @NotNull(message = "available flag is required")
        Boolean available,

        @Min(value = 0, message = "priceOverride must be non-negative (VND)")
        Long priceOverride
) {
}
