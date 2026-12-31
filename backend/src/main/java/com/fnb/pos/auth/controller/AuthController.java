package com.fnb.pos.auth.controller;

import com.fnb.pos.auth.dto.LoginRequest;
import com.fnb.pos.auth.dto.LoginResponse;
import com.fnb.pos.auth.dto.RegisterRequest;
import com.fnb.pos.auth.security.AuthenticatedUser;
import com.fnb.pos.auth.security.JwtService;
import com.fnb.pos.auth.security.SecurityUtils;
import com.fnb.pos.branch.entity.Branch;
import com.fnb.pos.branch.service.BranchService;
import com.fnb.pos.common.api.ApiResponse;
import com.fnb.pos.common.exception.BadRequestException;
import com.fnb.pos.common.exception.ConflictException;
import com.fnb.pos.user.entity.Role;
import com.fnb.pos.user.entity.User;
import com.fnb.pos.user.repository.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "0. Auth (Shared)", description = "JWT login, registration and current user profile for Staff & Admin")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final BranchService branchService;
    private final PasswordEncoder passwordEncoder;

    public AuthController(
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            UserRepository userRepository,
            BranchService branchService,
            PasswordEncoder passwordEncoder
    ) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.branchService = branchService;
        this.passwordEncoder = passwordEncoder;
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
                user.getBranchName(),
                user.getPermissionNames()
        ));
    }

    @PostMapping("/register")
    @Transactional
    @Operation(summary = "Register a new staff account (CASHIER or KITCHEN_STAFF) and receive a JWT access token")
    public ResponseEntity<ApiResponse<LoginResponse>> register(@Valid @RequestBody RegisterRequest request) {
        String username = request.username().trim().toLowerCase();
        String email = request.email().trim().toLowerCase();

        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new ConflictException("Tên đăng nhập đã tồn tại: " + username);
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Email đã được sử dụng: " + email);
        }

        Role role = request.role() != null ? request.role() : Role.CASHIER;
        if (role != Role.CASHIER && role != Role.KITCHEN_STAFF) {
            throw new BadRequestException("Chỉ có thể tự đăng ký với vai trò Thu ngân (CASHIER) hoặc Bếp/Bar (KITCHEN_STAFF)");
        }

        Branch branch = branchService.getEntityById(request.branchId());
        if (!branch.isActive()) {
            throw new BadRequestException("Chi nhánh đã chọn hiện không hoạt động");
        }

        User user = new User(
                branch,
                username,
                email,
                passwordEncoder.encode(request.password()),
                request.fullName().trim(),
                role
        );
        User saved = userRepository.save(user);

        AuthenticatedUser authUser = new AuthenticatedUser(saved);
        String token = jwtService.generateToken(authUser);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Đăng ký tài khoản thành công", new LoginResponse(
                        token,
                        "Bearer",
                        authUser.getId(),
                        authUser.getUsername(),
                        authUser.getFullName(),
                        authUser.getRole(),
                        authUser.getBranchId(),
                        authUser.getBranchCode(),
                        authUser.getBranchName(),
                        authUser.getPermissionNames()
                )));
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
                user.getBranchName(),
                user.getPermissionNames()
        ));
    }
}
