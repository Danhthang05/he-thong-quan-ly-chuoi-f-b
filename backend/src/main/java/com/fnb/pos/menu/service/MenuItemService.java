package com.fnb.pos.menu.service;

import com.fnb.pos.common.exception.BadRequestException;
import com.fnb.pos.common.exception.ConflictException;
import com.fnb.pos.common.exception.ResourceNotFoundException;
import com.fnb.pos.menu.dto.CreateMenuItemRequest;
import com.fnb.pos.menu.dto.MenuItemResponse;
import com.fnb.pos.menu.dto.UpdateMenuItemRequest;
import com.fnb.pos.menu.entity.Category;
import com.fnb.pos.menu.entity.MenuItem;
import com.fnb.pos.menu.entity.ModifierGroup;
import com.fnb.pos.menu.entity.ModifierOption;
import com.fnb.pos.menu.mapper.MenuMapper;
import com.fnb.pos.menu.repository.MenuItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class MenuItemService {

    private final MenuItemRepository menuItemRepository;
    private final CategoryService categoryService;

    public MenuItemService(MenuItemRepository menuItemRepository, CategoryService categoryService) {
        this.menuItemRepository = menuItemRepository;
        this.categoryService = categoryService;
    }

    @Transactional
    public MenuItemResponse create(CreateMenuItemRequest request) {
        String sku = normalizeSku(request.sku());
        if (menuItemRepository.existsBySkuIgnoreCase(sku)) {
            throw new ConflictException("Menu item SKU already exists: " + sku);
        }

        Category category = categoryService.getEntityById(request.categoryId());
        List<ModifierGroup> modifiers = request.modifiersConfig() == null ? List.of() : request.modifiersConfig();
        validateModifiersConfig(modifiers);

        MenuItem item = new MenuItem(
                category,
                sku,
                request.name().trim(),
                trimOrNull(request.description()),
                request.basePrice(),
                trimOrNull(request.imageUrl()),
                modifiers,
                request.sortOrder() == null ? 0 : request.sortOrder()
        );
        item.setIngredients(trimOrNull(request.ingredients()));
        item.setSpices(trimOrNull(request.spices()));
        item.setAllergens(trimOrNull(request.allergens()));
        item.setCalories(request.calories());
        item.setPrepTimeMinutes(request.prepTimeMinutes());
        item.setSpicyLevel(request.spicyLevel() == null ? 0 : request.spicyLevel());
        return MenuMapper.toMenuItemResponse(menuItemRepository.save(item));
    }

    @Transactional(readOnly = true)
    public List<MenuItemResponse> list(Long categoryId, boolean availableOnly) {
        return menuItemRepository.findAllWithCategory(categoryId, availableOnly).stream()
                .map(MenuMapper::toMenuItemResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public MenuItemResponse getById(Long id) {
        return MenuMapper.toMenuItemResponse(getEntityWithCategory(id));
    }

    @Transactional(readOnly = true)
    public MenuItem getEntityWithCategory(Long id) {
        return menuItemRepository.findByIdWithCategory(id)
                .orElseThrow(() -> new ResourceNotFoundException("Menu item not found with id: " + id));
    }

    @Transactional
    public MenuItemResponse update(Long id, UpdateMenuItemRequest request) {
        MenuItem item = getEntityWithCategory(id);
        String sku = normalizeSku(request.sku());
        if (menuItemRepository.existsBySkuIgnoreCaseAndIdNot(sku, id)) {
            throw new ConflictException("Menu item SKU already exists: " + sku);
        }

        Category category = categoryService.getEntityById(request.categoryId());
        List<ModifierGroup> modifiers = request.modifiersConfig() == null ? List.of() : request.modifiersConfig();
        validateModifiersConfig(modifiers);

        item.setCategory(category);
        item.setSku(sku);
        item.setName(request.name().trim());
        item.setDescription(trimOrNull(request.description()));
        item.setBasePrice(request.basePrice());
        item.setImageUrl(trimOrNull(request.imageUrl()));
        item.setModifiersConfig(modifiers);
        item.setAvailable(request.available());
        item.setSortOrder(request.sortOrder());
        item.setIngredients(trimOrNull(request.ingredients()));
        item.setSpices(trimOrNull(request.spices()));
        item.setAllergens(trimOrNull(request.allergens()));
        item.setCalories(request.calories());
        item.setPrepTimeMinutes(request.prepTimeMinutes());
        item.setSpicyLevel(request.spicyLevel() == null ? 0 : request.spicyLevel());

        return MenuMapper.toMenuItemResponse(menuItemRepository.save(item));
    }

    @Transactional
    public MenuItemResponse markUnavailable(Long id) {
        MenuItem item = getEntityWithCategory(id);
        item.setAvailable(false);
        return MenuMapper.toMenuItemResponse(menuItemRepository.save(item));
    }

    public void validateModifiersConfig(List<ModifierGroup> groups) {
        Set<String> groupCodes = new HashSet<>();
        for (ModifierGroup group : groups) {
            String normalizedGroupCode = group.code().trim().toLowerCase(Locale.ROOT);
            if (!groupCodes.add(normalizedGroupCode)) {
                throw new BadRequestException("Duplicate modifier group code: " + group.code());
            }

            if (group.options() == null || group.options().isEmpty()) {
                throw new BadRequestException("Modifier group '" + group.code() + "' must have at least one option");
            }
            if (group.required() && group.minSelect() < 1) {
                throw new BadRequestException("Required modifier group '" + group.code() + "' must have minSelect >= 1");
            }
            if (group.maxSelect() < group.minSelect()) {
                throw new BadRequestException("Modifier group '" + group.code() + "' cannot have maxSelect < minSelect");
            }
            if (group.minSelect() > group.options().size()) {
                throw new BadRequestException("Modifier group '" + group.code() + "' has minSelect greater than available options");
            }

            Set<String> optionCodes = new HashSet<>();
            for (ModifierOption option : group.options()) {
                String normalizedOptionCode = option.code().trim().toLowerCase(Locale.ROOT);
                if (!optionCodes.add(normalizedOptionCode)) {
                    throw new BadRequestException(
                            "Duplicate option code '" + option.code() + "' in modifier group '" + group.code() + "'"
                    );
                }
            }
        }
    }

    private String normalizeSku(String sku) {
        return sku.trim().toUpperCase(Locale.ROOT);
    }

    private String trimOrNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
