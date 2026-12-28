package com.fnb.pos.menu.entity;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.util.List;

public record ModifierGroup(
        @NotBlank(message = "Modifier group code is required")
        @Size(max = 40, message = "Modifier group code must be at most 40 characters")
        @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "Modifier group code may only contain letters, digits, underscores, and hyphens")
        String code,

        @NotBlank(message = "Modifier group name is required")
        @Size(max = 100, message = "Modifier group name must be at most 100 characters")
        String name,

        boolean required,

        @Min(value = 0, message = "minSelect must be non-negative")
        int minSelect,

        @Min(value = 1, message = "maxSelect must be at least 1")
        int maxSelect,

        @NotEmpty(message = "Modifier group must contain at least one option")
        @Valid
        List<ModifierOption> options
) {
}
