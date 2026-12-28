package com.fnb.pos.session.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record OpenSessionRequest(
        @Min(value = 1, message = "guestCount must be at least 1")
        @Max(value = 50, message = "guestCount must be at most 50")
        int guestCount
) {
}
