package com.fnb.pos.menu;

import com.fnb.pos.common.exception.BadRequestException;
import com.fnb.pos.common.exception.ConflictException;
import com.fnb.pos.menu.dto.CreateMenuItemRequest;
import com.fnb.pos.menu.dto.MenuItemResponse;
import com.fnb.pos.menu.entity.Category;
import com.fnb.pos.menu.entity.MenuItem;
import com.fnb.pos.menu.entity.ModifierGroup;
import com.fnb.pos.menu.entity.ModifierOption;
import com.fnb.pos.menu.repository.MenuItemRepository;
import com.fnb.pos.menu.service.CategoryService;
import com.fnb.pos.menu.service.MenuItemService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MenuItemServiceTest {

    @Mock
    private MenuItemRepository menuItemRepository;

    @Mock
    private CategoryService categoryService;

    @InjectMocks
    private MenuItemService menuItemService;

    private Category coffee;

    @BeforeEach
    void setUp() {
        coffee = new Category("Cà phê", "ca-phe", null, 1);
        coffee.setId(1L);
    }

    @Test
    void createWithValidJsonbModifiersSucceeds() {
        List<ModifierGroup> modifiers = List.of(
                new ModifierGroup("size", "Chọn size", true, 1, 1, List.of(
                        new ModifierOption("S", "Size S", 0, true),
                        new ModifierOption("L", "Size L", 10000, false)
                ))
        );
        when(menuItemRepository.existsBySkuIgnoreCase("CF-SUA-DA")).thenReturn(false);
        when(categoryService.getEntityById(1L)).thenReturn(coffee);
        when(menuItemRepository.save(any(MenuItem.class))).thenAnswer(inv -> {
            MenuItem item = inv.getArgument(0);
            item.setId(5L);
            return item;
        });

        MenuItemResponse response = menuItemService.create(
                new CreateMenuItemRequest(1L, "cf-sua-da", "Cà phê sữa đá", null, 35000L, null, modifiers, 1)
        );

        assertThat(response.sku()).isEqualTo("CF-SUA-DA");
        assertThat(response.basePrice()).isEqualTo(35000L);
        assertThat(response.modifiersConfig()).hasSize(1);
        assertThat(response.modifiersConfig().get(0).options()).hasSize(2);
    }

    @Test
    void createDuplicateSkuThrowsConflict() {
        when(menuItemRepository.existsBySkuIgnoreCase("CF-SUA-DA")).thenReturn(true);

        assertThatThrownBy(() -> menuItemService.create(
                new CreateMenuItemRequest(1L, "CF-SUA-DA", "Dup", null, 30000L, null, List.of(), 0)
        )).isInstanceOf(ConflictException.class);
    }

    @Test
    void validateRejectsDuplicateGroupCode() {
        List<ModifierGroup> groups = List.of(
                new ModifierGroup("size", "Size 1", true, 1, 1, List.of(new ModifierOption("S", "S", 0, true))),
                new ModifierGroup("SIZE", "Size 2", true, 1, 1, List.of(new ModifierOption("M", "M", 0, true)))
        );

        assertThatThrownBy(() -> menuItemService.validateModifiersConfig(groups))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Duplicate modifier group code");
    }

    @Test
    void validateRejectsRequiredGroupWithZeroMinSelect() {
        List<ModifierGroup> groups = List.of(
                new ModifierGroup("size", "Size", true, 0, 1, List.of(new ModifierOption("S", "S", 0, true)))
        );

        assertThatThrownBy(() -> menuItemService.validateModifiersConfig(groups))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("minSelect >= 1");
    }

    @Test
    void validateRejectsDuplicateOptionCode() {
        List<ModifierGroup> groups = List.of(
                new ModifierGroup("topping", "Topping", false, 0, 2, List.of(
                        new ModifierOption("PEARL", "Trân châu", 10000, false),
                        new ModifierOption("pearl", "Trân châu trắng", 10000, false)
                ))
        );

        assertThatThrownBy(() -> menuItemService.validateModifiersConfig(groups))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Duplicate option code");
    }

    @Test
    void validateRejectsMinSelectExceedingOptionsCount() {
        List<ModifierGroup> groups = List.of(
                new ModifierGroup("size", "Size", true, 2, 2, List.of(new ModifierOption("S", "S", 0, true)))
        );

        assertThatThrownBy(() -> menuItemService.validateModifiersConfig(groups))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("greater than available options");
    }
}
