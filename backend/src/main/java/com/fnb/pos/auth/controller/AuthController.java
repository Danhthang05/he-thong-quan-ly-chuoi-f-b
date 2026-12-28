package com.fnb.pos.auth.controller;

import com.fnb.pos.auth.dto.LoginRequest;
import com.fnb.pos.auth.dto.LoginResponse;
import com.fnb.pos.auth.security.AuthenticatedUser;
import com.fnb.pos.auth.security.JwtService;
import com.fnb.pos.auth.security.SecurityUtils;
import com.fnb.pos.common.api.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "0. Authentication", description = "JWT login and current user profile")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthController(AuthenticationManager authenticationManager, JwtService jwtService) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate staff user and receive a JWT access token")
    public ApiResponse<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.username().trim(), request.password())
        );
        AuthenticatedUser user = (AuthenticatedUser) auth.getPrincipal();
        String token = jwtService.generateToken(user);

        return ApiResponse.ok("Login successful", new LoginResponse(
                token,
                "Bearer",
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getRole(),
                user.getBranchId(),
                user.getBranchCode(),
                user.getBranchName()
        ));
    }

    @GetMapping("/me")
    @Operation(summary = "Get current authenticated user info")
    public ApiResponse<LoginResponse> me() {
        AuthenticatedUser user = SecurityUtils.getCurrentUser();
        return ApiResponse.ok(new LoginResponse(
                null,
                "Bearer",
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getRole(),
                user.getBranchId(),
                user.getBranchCode(),
                user.getBranchName()
        ));
    }
}
