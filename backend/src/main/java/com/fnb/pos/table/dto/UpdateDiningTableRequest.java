package com.fnb.pos.table.dto;

import jakarta.validation.constraints.*;

public record UpdateDiningTableRequest(
        @NotBlank(message = "Table code is required")
        @Size(max = 32, message = "Table code must be at most 32 characters")
        @Pattern(regexp = "^[A-Za-z0-9-]+$", message = "Table code may only contain letters, digits, and hyphens")
        String tableCode,

        @NotBlank(message = "Table name is required")
        @Size(max = 100, message = "Table name must be at most 100 characters")
        String tableName,

        @NotNull(message = "Capacity is required")
        @Min(value = 1, message = "Capacity must be at least 1")
        @Max(value = 50, message = "Capacity must be at most 50")
        Integer capacity,

        @NotNull(message = "active flag is required")
        Boolean active
) {
}
