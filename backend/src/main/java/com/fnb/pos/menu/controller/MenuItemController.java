package com.fnb.pos.menu.controller;

import com.fnb.pos.common.api.ApiResponse;
import com.fnb.pos.menu.dto.CreateMenuItemRequest;
import com.fnb.pos.menu.dto.MenuItemResponse;
import com.fnb.pos.menu.dto.UpdateMenuItemRequest;
import com.fnb.pos.menu.service.MenuItemService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/menu-items")
@Tag(name = "3. Admin - Master Menu", description = "Global menu items with PostgreSQL JSONB modifiers_config")
public class MenuItemController {

    private final MenuItemService menuItemService;

    public MenuItemController(MenuItemService menuItemService) {
        this.menuItemService = menuItemService;
    }

    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Create a master menu item (supports flexible JSONB modifiersConfig)")
    public ResponseEntity<ApiResponse<MenuItemResponse>> create(@Valid @RequestBody CreateMenuItemRequest request) {
        MenuItemResponse response = menuItemService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Menu item created successfully", response));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER', 'KITCHEN_STAFF')")
    @Operation(summary = "List master menu items")
    public ApiResponse<List<MenuItemResponse>> list(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(defaultValue = "false") boolean availableOnly
    ) {
        return ApiResponse.ok(menuItemService.list(categoryId, availableOnly));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER', 'KITCHEN_STAFF')")
    @Operation(summary = "Get menu item by id")
    public ApiResponse<MenuItemResponse> getById(@PathVariable Long id) {
        return ApiResponse.ok(menuItemService.getById(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Update a master menu item and its JSONB modifiersConfig")
    public ApiResponse<MenuItemResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody UpdateMenuItemRequest request
    ) {
        return ApiResponse.ok("Menu item updated successfully", menuItemService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Mark a master menu item unavailable globally (preserves historical order items)")
    public ApiResponse<MenuItemResponse> markUnavailable(@PathVariable Long id) {
        return ApiResponse.ok("Menu item marked unavailable", menuItemService.markUnavailable(id));
    }
}
