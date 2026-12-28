package com.fnb.pos.menu.controller;

import com.fnb.pos.common.api.ApiResponse;
import com.fnb.pos.menu.dto.BranchMenuItemResponse;
import com.fnb.pos.menu.dto.UpsertBranchMenuItemRequest;
import com.fnb.pos.menu.service.BranchMenuService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/branches/{branchId}/menu")
@Tag(name = "5. Branch Menu", description = "Effective branch menu with per-branch availability and price overrides")
public class BranchMenuController {

    private final BranchMenuService branchMenuService;

    public BranchMenuController(BranchMenuService branchMenuService) {
        this.branchMenuService = branchMenuService;
    }

    @GetMapping
    @Operation(summary = "Get effective menu for a specific branch (merges master menu with branch overrides)")
    public ApiResponse<List<BranchMenuItemResponse>> getEffectiveMenu(
            @PathVariable Long branchId,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(defaultValue = "false") boolean availableOnly
    ) {
        return ApiResponse.ok(branchMenuService.getEffectiveMenu(branchId, categoryId, availableOnly));
    }

    @PutMapping("/{menuItemId}")
    @Operation(summary = "Set or update per-branch availability and optional price override for a menu item")
    public ApiResponse<BranchMenuItemResponse> upsertOverride(
            @PathVariable Long branchId,
            @PathVariable Long menuItemId,
            @Valid @RequestBody UpsertBranchMenuItemRequest request
    ) {
        return ApiResponse.ok(
                "Branch menu override saved",
                branchMenuService.upsertOverride(branchId, menuItemId, request)
        );
    }
}
