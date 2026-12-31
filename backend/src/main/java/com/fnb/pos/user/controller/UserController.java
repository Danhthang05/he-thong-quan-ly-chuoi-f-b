package com.fnb.pos.user.controller;

import com.fnb.pos.common.api.ApiResponse;
import com.fnb.pos.user.dto.CreateUserRequest;
import com.fnb.pos.user.dto.RbacMatrixResponse;
import com.fnb.pos.user.dto.UpdateUserRoleRequest;
import com.fnb.pos.user.dto.UpdateUserStatusRequest;
import com.fnb.pos.user.dto.UserResponse;
import com.fnb.pos.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/users")
@Tag(name = "3. Admin - Users & RBAC", description = "Staff account management and RBAC permission matrix")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping
    @PreAuthorize("hasAuthority('USER_MANAGE')")
    @Operation(summary = "Create a new staff/admin user")
    public ResponseEntity<ApiResponse<UserResponse>> create(@Valid @RequestBody CreateUserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Tạo tài khoản nhân viên thành công", userService.create(request)));
    }

    @GetMapping
    @PreAuthorize("hasAuthority('USER_VIEW')")
    @Operation(summary = "List users (scoped to branch for BRANCH_MANAGER)")
    public ApiResponse<List<UserResponse>> list(@RequestParam(required = false) Long branchId) {
        return ApiResponse.ok(userService.list(branchId));
    }

    @PatchMapping("/{id}/role")
    @PreAuthorize("hasAuthority('USER_MANAGE')")
    @Operation(summary = "Update user role and optional branch assignment")
    public ApiResponse<UserResponse> updateRole(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRoleRequest request
    ) {
        return ApiResponse.ok("Cập nhật vai trò thành công", userService.updateRole(id, request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('USER_MANAGE')")
    @Operation(summary = "Activate or deactivate a staff account")
    public ApiResponse<UserResponse> updateStatus(
            @PathVariable Long id,
            @RequestBody UpdateUserStatusRequest request
    ) {
        return ApiResponse.ok("Cập nhật trạng thái tài khoản thành công", userService.updateStatus(id, request));
    }

    @GetMapping("/rbac-matrix")
    @PreAuthorize("hasAuthority('RBAC_VIEW')")
    @Operation(summary = "Get the full RBAC role-to-permission matrix")
    public ApiResponse<RbacMatrixResponse> getRbacMatrix() {
        return ApiResponse.ok(userService.getRbacMatrix());
    }
}
