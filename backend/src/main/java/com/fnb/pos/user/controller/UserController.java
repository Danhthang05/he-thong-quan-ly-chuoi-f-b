package com.fnb.pos.user.controller;

import com.fnb.pos.common.api.ApiResponse;
import com.fnb.pos.user.dto.CreateUserRequest;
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
@Tag(name = "3. Admin - Users & RBAC", description = "Staff account management")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Create a new staff/admin user")
    public ResponseEntity<ApiResponse<UserResponse>> create(@Valid @RequestBody CreateUserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("User created successfully", userService.create(request)));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'BRANCH_MANAGER')")
    @Operation(summary = "List users (scoped to branch for BRANCH_MANAGER)")
    public ApiResponse<List<UserResponse>> list(@RequestParam(required = false) Long branchId) {
        return ApiResponse.ok(userService.list(branchId));
    }
}
