package com.fnb.pos.menu.controller;

import com.fnb.pos.auth.security.SecurityUtils;
import com.fnb.pos.common.api.ApiResponse;
import com.fnb.pos.menu.dto.BranchMenuItemResponse;
import com.fnb.pos.menu.dto.UpsertBranchMenuItemRequest;
import com.fnb.pos.menu.service.BranchMenuService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/branches/{branchId}/menu")
@Tag(name = "3. Admin - Branch Menu", description = "Effective branch menu with per-branch availability and price overrides")
public class BranchMenuController {

    private final BranchMenuService branchMenuService;

    public BranchMenuController(BranchMenuService branchMenuService) {
        this.branchMenuService = branchMenuService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER', 'KITCHEN_STAFF')")
    @Operation(summary = "Get effective menu for a specific branch (merges master menu with branch overrides)")
    public ApiResponse<List<BranchMenuItemResponse>> getEffectiveMenu(
            @PathVariable Long branchId,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(defaultValue = "false") boolean availableOnly
    ) {
        SecurityUtils.requireBranchAccess(SecurityUtils.getCurrentUser(), branchId);
        return ApiResponse.ok(branchMenuService.getEffectiveMenu(branchId, categoryId, availableOnly));
    }

    @PutMapping("/{menuItemId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER')")
    @Operation(summary = "Set or update per-branch availability and optional price override for a menu item")
    public ApiResponse<BranchMenuItemResponse> upsertOverride(
            @PathVariable Long branchId,
            @PathVariable Long menuItemId,
            @Valid @RequestBody UpsertBranchMenuItemRequest request
    ) {
        SecurityUtils.requireBranchAccess(SecurityUtils.getCurrentUser(), branchId);
        return ApiResponse.ok(
                "Branch menu override saved",
                branchMenuService.upsertOverride(branchId, menuItemId, request)
        );
    }

    @PatchMapping("/{menuItemId}/availability")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER', 'KITCHEN_STAFF')")
    @Operation(summary = "Toggle item sold-out/available status at a branch (used by Kitchen/KDS)")
    public ApiResponse<BranchMenuItemResponse> updateAvailability(
            @PathVariable Long branchId,
            @PathVariable Long menuItemId,
            @Valid @RequestBody UpdateAvailabilityRequest request
    ) {
        SecurityUtils.requireBranchAccess(SecurityUtils.getCurrentUser(), branchId);
        return ApiResponse.ok(
                request.available() ? "Item marked available" : "Item marked sold out",
                branchMenuService.updateAvailability(branchId, menuItemId, request.available())
        );
    }

    public record UpdateAvailabilityRequest(@NotNull Boolean available) {
    }
}
