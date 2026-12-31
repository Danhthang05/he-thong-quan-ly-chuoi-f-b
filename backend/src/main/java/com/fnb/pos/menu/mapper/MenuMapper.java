package com.fnb.pos.menu.mapper;

import com.fnb.pos.menu.dto.BranchMenuItemResponse;
import com.fnb.pos.menu.dto.CategoryResponse;
import com.fnb.pos.menu.dto.MenuItemResponse;
import com.fnb.pos.menu.entity.BranchMenuItem;
import com.fnb.pos.menu.entity.Category;
import com.fnb.pos.menu.entity.MenuItem;

import java.util.List;

public final class MenuMapper {

    private MenuMapper() {
    }

    public static CategoryResponse toCategoryResponse(Category category) {
        return new CategoryResponse(
                category.getId(),
                category.getName(),
                category.getSlug(),
                category.getDescription(),
                category.getSortOrder(),
                category.isActive(),
                category.getCreatedAt(),
                category.getUpdatedAt()
        );
    }

    public static MenuItemResponse toMenuItemResponse(MenuItem item) {
        return new MenuItemResponse(
                item.getId(),
                item.getCategory().getId(),
                item.getCategory().getName(),
                item.getSku(),
                item.getName(),
                item.getDescription(),
                item.getBasePrice(),
                item.getImageUrl(),
                item.getModifiersConfig() == null ? List.of() : List.copyOf(item.getModifiersConfig()),
                item.isAvailable(),
                item.getSortOrder(),
                item.getCreatedAt(),
                item.getUpdatedAt(),
                item.getIngredients(),
                item.getSpices(),
                item.getAllergens(),
                item.getCalories(),
                item.getPrepTimeMinutes(),
                item.getSpicyLevel()
        );
    }

    public static BranchMenuItemResponse toBranchMenuItemResponse(
            Long branchId,
            MenuItem item,
            BranchMenuItem override
    ) {
        Long priceOverride = override != null ? override.getPriceOverride() : null;
        long effectivePrice = priceOverride != null ? priceOverride : item.getBasePrice();
        Boolean branchAvailable = override != null ? override.isAvailable() : null;
        boolean effectiveAvailable = item.isAvailable() && (override == null || override.isAvailable());

        return new BranchMenuItemResponse(
                branchId,
                item.getId(),
                item.getCategory().getId(),
                item.getCategory().getName(),
                item.getSku(),
                item.getName(),
                item.getDescription(),
                item.getImageUrl(),
                item.getBasePrice(),
                priceOverride,
                effectivePrice,
                item.isAvailable(),
                branchAvailable,
                effectiveAvailable,
                item.getModifiersConfig() == null ? List.of() : List.copyOf(item.getModifiersConfig()),
                item.getIngredients(),
                item.getSpices(),
                item.getAllergens(),
                item.getCalories(),
                item.getPrepTimeMinutes(),
                item.getSpicyLevel()
        );
    }
}
