package com.fnb.pos.menu;

import com.fnb.pos.branch.entity.Branch;
import com.fnb.pos.branch.service.BranchService;
import com.fnb.pos.menu.dto.BranchMenuItemResponse;
import com.fnb.pos.menu.entity.BranchMenuItem;
import com.fnb.pos.menu.entity.Category;
import com.fnb.pos.menu.entity.MenuItem;
import com.fnb.pos.menu.repository.BranchMenuItemRepository;
import com.fnb.pos.menu.repository.MenuItemRepository;
import com.fnb.pos.menu.service.BranchMenuService;
import com.fnb.pos.menu.service.MenuItemService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BranchMenuServiceTest {

    @Mock
    private BranchService branchService;

    @Mock
    private MenuItemService menuItemService;

    @Mock
    private MenuItemRepository menuItemRepository;

    @Mock
    private BranchMenuItemRepository branchMenuItemRepository;

    @InjectMocks
    private BranchMenuService branchMenuService;

    @Test
    void getEffectiveMenuMergesOverridesAndFiltersAvailableOnly() {
        Branch hcm = new Branch("HCM-Q1-01", "HCM", "48 Nguyen Hue", null);
        hcm.setId(2L);
        Category category = new Category("Cà phê", "ca-phe", null, 1);
        category.setId(1L);

        MenuItem coffee = new MenuItem(category, "CF-01", "Cà phê", null, 35000L, null, List.of(), 1);
        coffee.setId(10L);
        MenuItem cake = new MenuItem(category, "CK-01", "Tiramisu", null, 55000L, null, List.of(), 2);
        cake.setId(11L);

        BranchMenuItem coffeeOverride = new BranchMenuItem(hcm, coffee, true, 39000L);
        BranchMenuItem cakeOverride = new BranchMenuItem(hcm, cake, false, null);

        when(branchService.getEntityById(2L)).thenReturn(hcm);
        when(menuItemRepository.findAllWithCategory(null, false)).thenReturn(List.of(coffee, cake));
        when(branchMenuItemRepository.findByIdBranchId(2L)).thenReturn(List.of(coffeeOverride, cakeOverride));

        List<BranchMenuItemResponse> all = branchMenuService.getEffectiveMenu(2L, null, false);
        assertThat(all).hasSize(2);
        assertThat(all.get(0).effectivePrice()).isEqualTo(39000L);
        assertThat(all.get(0).effectiveAvailable()).isTrue();
        assertThat(all.get(1).effectivePrice()).isEqualTo(55000L);
        assertThat(all.get(1).effectiveAvailable()).isFalse();

        List<BranchMenuItemResponse> availableOnly = branchMenuService.getEffectiveMenu(2L, null, true);
        assertThat(availableOnly).hasSize(1);
        assertThat(availableOnly.get(0).sku()).isEqualTo("CF-01");
    }
}
