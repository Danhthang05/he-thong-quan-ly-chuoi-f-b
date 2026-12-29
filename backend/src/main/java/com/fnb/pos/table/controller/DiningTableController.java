package com.fnb.pos.table.controller;

import com.fnb.pos.auth.security.SecurityUtils;
import com.fnb.pos.common.api.ApiResponse;
import com.fnb.pos.table.dto.CreateDiningTableRequest;
import com.fnb.pos.table.dto.DiningTableResponse;
import com.fnb.pos.table.dto.UpdateDiningTableRequest;
import com.fnb.pos.table.dto.UpdateTableStatusRequest;
import com.fnb.pos.table.entity.TableStatus;
import com.fnb.pos.table.service.DiningTableService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "3. Admin - Dining Tables & QR", description = "Dining table management and QR secret rotation")
public class DiningTableController {

    private final DiningTableService tableService;

    public DiningTableController(DiningTableService tableService) {
        this.tableService = tableService;
    }

    @PostMapping("/branches/{branchId}/tables")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER')")
    @Operation(summary = "Create a dining table in a branch")
    public ResponseEntity<ApiResponse<DiningTableResponse>> create(
            @PathVariable Long branchId,
            @Valid @RequestBody CreateDiningTableRequest request
    ) {
        SecurityUtils.requireBranchAccess(SecurityUtils.getCurrentUser(), branchId);
        DiningTableResponse response = tableService.create(branchId, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Dining table created successfully", response));
    }

    @GetMapping("/branches/{branchId}/tables")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER', 'KITCHEN_STAFF')")
    @Operation(summary = "List dining tables for a branch")
    public ApiResponse<List<DiningTableResponse>> listByBranch(
            @PathVariable Long branchId,
            @RequestParam(required = false) TableStatus status,
            @RequestParam(defaultValue = "false") boolean includeInactive
    ) {
        SecurityUtils.requireBranchAccess(SecurityUtils.getCurrentUser(), branchId);
        return ApiResponse.ok(tableService.listByBranch(branchId, status, includeInactive));
    }

    @GetMapping("/tables/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER', 'KITCHEN_STAFF')")
    @Operation(summary = "Get dining table details by id")
    public ApiResponse<DiningTableResponse> getById(@PathVariable Long id) {
        return ApiResponse.ok(tableService.getById(id));
    }

    @PutMapping("/tables/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER')")
    @Operation(summary = "Update dining table info")
    public ApiResponse<DiningTableResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody UpdateDiningTableRequest request
    ) {
        return ApiResponse.ok("Dining table updated successfully", tableService.update(id, request));
    }

    @PatchMapping("/tables/{id}/status")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER')")
    @Operation(summary = "Update dining table status (EMPTY, OCCUPIED, RESERVED)")
    public ApiResponse<DiningTableResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateTableStatusRequest request
    ) {
        return ApiResponse.ok("Table status updated successfully", tableService.updateStatus(id, request.status()));
    }

    @PostMapping("/tables/{id}/rotate-qr")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER')")
    @Operation(summary = "Rotate table QR secret and increment qrVersion (invalidates old printed QR)")
    public ApiResponse<DiningTableResponse> rotateQr(@PathVariable Long id) {
        return ApiResponse.ok("QR secret rotated successfully", tableService.rotateQrSecret(id));
    }

    @DeleteMapping("/tables/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER')")
    @Operation(summary = "Soft-deactivate a dining table")
    public ApiResponse<DiningTableResponse> deactivate(@PathVariable Long id) {
        return ApiResponse.ok("Dining table deactivated successfully", tableService.deactivate(id));
    }
}
