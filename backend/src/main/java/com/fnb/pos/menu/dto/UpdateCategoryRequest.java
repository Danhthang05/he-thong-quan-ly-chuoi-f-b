package com.fnb.pos.menu.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateCategoryRequest(
        @NotBlank(message = "Category name is required")
        @Size(max = 120, message = "Category name must be at most 120 characters")
        String name,

        @NotBlank(message = "Category slug is required")
        @Size(max = 140, message = "Category slug must be at most 140 characters")
        @Pattern(regexp = "^[a-z0-9-]+$", message = "Slug must be lowercase letters, digits, or hyphens")
        String slug,

        @Size(max = 500, message = "Description must be at most 500 characters")
        String description,

        @NotNull(message = "sortOrder is required")
        Integer sortOrder,

        @NotNull(message = "active flag is required")
        Boolean active
) {
}
