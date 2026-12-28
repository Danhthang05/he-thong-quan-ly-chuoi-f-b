package com.fnb.pos.branch.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateBranchRequest(
        @NotBlank(message = "Branch code is required")
        @Size(max = 32, message = "Branch code must be at most 32 characters")
        @Pattern(regexp = "^[A-Za-z0-9-]+$", message = "Branch code may only contain letters, digits, and hyphens")
        String code,

        @NotBlank(message = "Branch name is required")
        @Size(max = 150, message = "Branch name must be at most 150 characters")
        String name,

        @NotBlank(message = "Address is required")
        @Size(max = 255, message = "Address must be at most 255 characters")
        String address,

        @Size(max = 30, message = "Phone must be at most 30 characters")
        String phone,

        @NotNull(message = "active flag is required")
        Boolean active
) {
}
