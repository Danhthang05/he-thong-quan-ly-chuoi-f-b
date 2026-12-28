package com.fnb.pos.order.dto;

import jakarta.validation.constraints.NotBlank;

public record SelectedOptionInput(
        @NotBlank(message = "groupCode is required")
        String groupCode,

        @NotBlank(message = "optionCode is required")
        String optionCode
) {
}
