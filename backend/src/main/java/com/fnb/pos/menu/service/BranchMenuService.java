package com.fnb.pos.menu.service;

import com.fnb.pos.branch.entity.Branch;
import com.fnb.pos.branch.service.BranchService;
import com.fnb.pos.menu.dto.BranchMenuItemResponse;
import com.fnb.pos.menu.dto.UpsertBranchMenuItemRequest;
import com.fnb.pos.menu.entity.BranchMenuItem;
import com.fnb.pos.menu.entity.BranchMenuItemId;
import com.fnb.pos.menu.entity.MenuItem;
import com.fnb.pos.menu.mapper.MenuMapper;
import com.fnb.pos.menu.repository.BranchMenuItemRepository;
import com.fnb.pos.menu.repository.MenuItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class BranchMenuService {

    private final BranchService branchService;
    private final MenuItemService menuItemService;
    private final MenuItemRepository menuItemRepository;
    private final BranchMenuItemRepository branchMenuItemRepository;

    public BranchMenuService(
            BranchService branchService,
            MenuItemService menuItemService,
            MenuItemRepository menuItemRepository,
            BranchMenuItemRepository branchMenuItemRepository
    ) {
        this.branchService = branchService;
        this.menuItemService = menuItemService;
        this.menuItemRepository = menuItemRepository;
        this.branchMenuItemRepository = branchMenuItemRepository;
    }

    @Transactional(readOnly = true)
    public List<BranchMenuItemResponse> getEffectiveMenu(Long branchId, Long categoryId, boolean availableOnly) {
        branchService.getEntityById(branchId);

        List<MenuItem> items = menuItemRepository.findAllWithCategory(categoryId, false);
        Map<Long, BranchMenuItem> overridesByItemId = branchMenuItemRepository.findByIdBranchId(branchId).stream()
                .collect(Collectors.toMap(o -> o.getId().getMenuItemId(), Function.identity()));

        return items.stream()
                .map(item -> MenuMapper.toBranchMenuItemResponse(branchId, item, overridesByItemId.get(item.getId())))
                .filter(response -> !availableOnly || response.effectiveAvailable())
                .toList();
    }

    @Transactional
    public BranchMenuItemResponse upsertOverride(Long branchId, Long menuItemId, UpsertBranchMenuItemRequest request) {
        Branch branch = branchService.getEntityById(branchId);
        MenuItem menuItem = menuItemService.getEntityWithCategory(menuItemId);

        BranchMenuItemId id = new BranchMenuItemId(branchId, menuItemId);
        BranchMenuItem override = branchMenuItemRepository.findById(id)
                .orElseGet(() -> new BranchMenuItem(branch, menuItem, request.available(), request.priceOverride()));

        override.setAvailable(request.available());
        override.setPriceOverride(request.priceOverride());

        BranchMenuItem saved = branchMenuItemRepository.save(override);
        return MenuMapper.toBranchMenuItemResponse(branchId, menuItem, saved);
    }

    @Transactional
    public BranchMenuItemResponse updateAvailability(Long branchId, Long menuItemId, boolean available) {
        Branch branch = branchService.getEntityById(branchId);
        MenuItem menuItem = menuItemService.getEntityWithCategory(menuItemId);

        BranchMenuItemId id = new BranchMenuItemId(branchId, menuItemId);
        BranchMenuItem override = branchMenuItemRepository.findById(id)
                .orElseGet(() -> new BranchMenuItem(branch, menuItem, available, null));

        override.setAvailable(available);

        BranchMenuItem saved = branchMenuItemRepository.save(override);
        return MenuMapper.toBranchMenuItemResponse(branchId, menuItem, saved);
    }
}
