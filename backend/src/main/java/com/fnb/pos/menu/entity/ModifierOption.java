package com.fnb.pos.menu.entity;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ModifierOption(
        @NotBlank(message = "Option code is required")
        @Size(max = 40, message = "Option code must be at most 40 characters")
        @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "Option code may only contain letters, digits, underscores, and hyphens")
        String code,

        @NotBlank(message = "Option label is required")
        @Size(max = 100, message = "Option label must be at most 100 characters")
        String label,

        @Min(value = 0, message = "Option priceDelta must be non-negative")
        long priceDelta,

        boolean defaultSelected
) {
}
