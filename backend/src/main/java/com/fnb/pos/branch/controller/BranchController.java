package com.fnb.pos.branch.controller;

import com.fnb.pos.branch.dto.BranchResponse;
import com.fnb.pos.branch.dto.CreateBranchRequest;
import com.fnb.pos.branch.dto.UpdateBranchRequest;
import com.fnb.pos.branch.service.BranchService;
import com.fnb.pos.common.api.ApiResponse;
import com.fnb.pos.common.api.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/branches")
@Tag(name = "3. Admin - Branches", description = "Multi-branch chain location management")
public class BranchController {

    private final BranchService branchService;

    public BranchController(BranchService branchService) {
        this.branchService = branchService;
    }

    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Create a new branch")
    public ResponseEntity<ApiResponse<BranchResponse>> create(@Valid @RequestBody CreateBranchRequest request) {
        BranchResponse response = branchService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Branch created successfully", response));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER', 'KITCHEN_STAFF')")
    @Operation(summary = "List branches (paginated)")
    public ApiResponse<PageResponse<BranchResponse>> list(
            @RequestParam(defaultValue = "false") boolean activeOnly,
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ApiResponse.ok(branchService.list(activeOnly, pageable));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER', 'KITCHEN_STAFF')")
    @Operation(summary = "Get branch details by id")
    public ApiResponse<BranchResponse> getById(@PathVariable Long id) {
        return ApiResponse.ok(branchService.getById(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Update branch details")
    public ApiResponse<BranchResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody UpdateBranchRequest request
    ) {
        return ApiResponse.ok("Branch updated successfully", branchService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Soft-deactivate a branch (preserves historical orders/tables)")
    public ApiResponse<BranchResponse> deactivate(@PathVariable Long id) {
        return ApiResponse.ok("Branch deactivated successfully", branchService.deactivate(id));
    }
}
