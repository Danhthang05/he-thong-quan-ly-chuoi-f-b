package com.fnb.pos.menu.dto;

import com.fnb.pos.menu.entity.ModifierGroup;

import java.util.List;

public record BranchMenuItemResponse(
        Long branchId,
        Long menuItemId,
        Long categoryId,
        String categoryName,
        String sku,
        String name,
        String description,
        String imageUrl,
        long basePrice,
        Long priceOverride,
        long effectivePrice,
        boolean globalAvailable,
        Boolean branchAvailable,
        boolean effectiveAvailable,
        List<ModifierGroup> modifiersConfig,
        String ingredients,
        String spices,
        String allergens,
        Integer calories,
        Integer prepTimeMinutes,
        int spicyLevel
) {
}
