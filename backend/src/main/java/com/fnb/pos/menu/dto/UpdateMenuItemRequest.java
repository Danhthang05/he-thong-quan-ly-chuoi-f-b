package com.fnb.pos.menu.dto;

import com.fnb.pos.menu.entity.ModifierGroup;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record UpdateMenuItemRequest(
        @NotNull(message = "categoryId is required")
        Long categoryId,

        @NotBlank(message = "SKU is required")
        @Size(max = 64, message = "SKU must be at most 64 characters")
        @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "SKU may only contain letters, digits, underscores, and hyphens")
        String sku,

        @NotBlank(message = "Menu item name is required")
        @Size(max = 150, message = "Menu item name must be at most 150 characters")
        String name,

        @Size(max = 1000, message = "Description must be at most 1000 characters")
        String description,

        @NotNull(message = "basePrice is required")
        @Min(value = 0, message = "basePrice must be non-negative (VND)")
        Long basePrice,

        @Size(max = 500, message = "imageUrl must be at most 500 characters")
        String imageUrl,

        @Valid
        List<ModifierGroup> modifiersConfig,

        @NotNull(message = "available flag is required")
        Boolean available,

        @NotNull(message = "sortOrder is required")
        Integer sortOrder,

        @Size(max = 1000, message = "Ingredients must be at most 1000 characters")
        String ingredients,

        @Size(max = 500, message = "Spices must be at most 500 characters")
        String spices,

        @Size(max = 300, message = "Allergens must be at most 300 characters")
        String allergens,

        @Min(value = 0, message = "Calories must be non-negative")
        Integer calories,

        @Min(value = 0, message = "Prep time must be non-negative")
        Integer prepTimeMinutes,

        @Min(value = 0, message = "Spicy level must be between 0 and 3")
        @Max(value = 3, message = "Spicy level must be between 0 and 3")
        Integer spicyLevel
) {
    public UpdateMenuItemRequest(
            Long categoryId,
            String sku,
            String name,
            String description,
            Long basePrice,
            String imageUrl,
            List<ModifierGroup> modifiersConfig,
            Boolean available,
            Integer sortOrder
    ) {
        this(categoryId, sku, name, description, basePrice, imageUrl, modifiersConfig, available, sortOrder,
                null, null, null, null, null, 0);
    }
}
