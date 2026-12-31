package com.fnb.pos.menu.dto;

import com.fnb.pos.menu.entity.ModifierGroup;

import java.time.Instant;
import java.util.List;

public record MenuItemResponse(
        Long id,
        Long categoryId,
        String categoryName,
        String sku,
        String name,
        String description,
        long basePrice,
        String imageUrl,
        List<ModifierGroup> modifiersConfig,
        boolean available,
        int sortOrder,
        Instant createdAt,
        Instant updatedAt,
        String ingredients,
        String spices,
        String allergens,
        Integer calories,
        Integer prepTimeMinutes,
        int spicyLevel
) {
}
