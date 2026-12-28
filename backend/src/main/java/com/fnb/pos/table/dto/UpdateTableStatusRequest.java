package com.fnb.pos.table.dto;

import com.fnb.pos.table.entity.TableStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateTableStatusRequest(
        @NotNull(message = "Table status is required")
        TableStatus status
) {
}
