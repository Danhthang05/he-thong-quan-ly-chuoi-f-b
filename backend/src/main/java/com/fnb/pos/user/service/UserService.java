package com.fnb.pos.user.service;

import com.fnb.pos.auth.security.AuthenticatedUser;
import com.fnb.pos.auth.security.SecurityUtils;
import com.fnb.pos.branch.entity.Branch;
import com.fnb.pos.branch.service.BranchService;
import com.fnb.pos.common.exception.BadRequestException;
import com.fnb.pos.common.exception.ConflictException;
import com.fnb.pos.common.exception.ForbiddenException;
import com.fnb.pos.common.exception.ResourceNotFoundException;
import com.fnb.pos.user.dto.CreateUserRequest;
import com.fnb.pos.user.dto.RbacMatrixResponse;
import com.fnb.pos.user.dto.UpdateUserRoleRequest;
import com.fnb.pos.user.dto.UpdateUserStatusRequest;
import com.fnb.pos.user.dto.UserResponse;
import com.fnb.pos.user.entity.Permission;
import com.fnb.pos.user.entity.Role;
import com.fnb.pos.user.entity.User;
import com.fnb.pos.user.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final BranchService branchService;
    private final PasswordEncoder passwordEncoder;

    public UserService(
            UserRepository userRepository,
            BranchService branchService,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.branchService = branchService;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UserResponse create(CreateUserRequest request) {
        AuthenticatedUser current = SecurityUtils.getCurrentUser();
        String username = request.username().trim().toLowerCase();
        String email = request.email().trim().toLowerCase();

        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new ConflictException("Tên đăng nhập đã tồn tại: " + username);
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Email đã tồn tại: " + email);
        }

        if (!current.isSuperAdmin()) {
            if (request.role() != Role.CASHIER && request.role() != Role.KITCHEN_STAFF) {
                throw new ForbiddenException("Quản lý chi nhánh chỉ có thể tạo tài khoản Thu ngân hoặc Bếp/Bar");
            }
        }

        Branch branch = null;
        if (request.role() == Role.SUPER_ADMIN) {
            if (request.branchId() != null) {
                throw new BadRequestException("SUPER_ADMIN không gắn với chi nhánh cụ thể");
            }
        } else {
            Long targetBranchId = current.isSuperAdmin() ? request.branchId() : current.getBranchId();
            if (targetBranchId == null) {
                throw new BadRequestException("Cần chọn chi nhánh cho vai trò " + request.role());
            }
            SecurityUtils.requireBranchAccess(current, targetBranchId);
            branch = branchService.getEntityById(targetBranchId);
        }

        User user = new User(
                branch,
                username,
                email,
                passwordEncoder.encode(request.password()),
                request.fullName().trim(),
                request.role()
        );
        return toResponse(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public List<UserResponse> list(Long branchId) {
        AuthenticatedUser current = SecurityUtils.getCurrentUser();
        Long scopedBranchId = SecurityUtils.resolveBranchScope(current, branchId);
        return userRepository.findAllWithBranch(scopedBranchId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public UserResponse updateRole(Long userId, UpdateUserRoleRequest request) {
        AuthenticatedUser current = SecurityUtils.getCurrentUser();
        if (current.getId().equals(userId)) {
            throw new BadRequestException("Không thể tự thay đổi vai trò của chính mình");
        }

        User target = getEntityById(userId);
        if (!current.isSuperAdmin()) {
            if (target.getBranch() == null || !current.hasBranchAccess(target.getBranch().getId())) {
                throw new ForbiddenException("Không có quyền chỉnh sửa nhân viên thuộc chi nhánh khác");
            }
            if (target.getRole() == Role.SUPER_ADMIN || target.getRole() == Role.BRANCH_MANAGER) {
                throw new ForbiddenException("Quản lý chi nhánh không thể thay đổi vai trò của quản trị viên");
            }
            if (request.role() != Role.CASHIER && request.role() != Role.KITCHEN_STAFF) {
                throw new ForbiddenException("Quản lý chi nhánh chỉ có thể gán vai trò Thu ngân hoặc Bếp/Bar");
            }
        }

        if (request.role() == Role.SUPER_ADMIN) {
            target.setBranch(null);
        } else {
            Long targetBranchId = request.branchId() != null
                    ? request.branchId()
                    : (target.getBranch() != null ? target.getBranch().getId() : current.getBranchId());
            if (targetBranchId == null) {
                throw new BadRequestException("Cần chọn chi nhánh cho vai trò " + request.role());
            }
            SecurityUtils.requireBranchAccess(current, targetBranchId);
            target.setBranch(branchService.getEntityById(targetBranchId));
        }

        target.setRole(request.role());
        return toResponse(userRepository.save(target));
    }

    @Transactional
    public UserResponse updateStatus(Long userId, UpdateUserStatusRequest request) {
        AuthenticatedUser current = SecurityUtils.getCurrentUser();
        if (current.getId().equals(userId)) {
            throw new BadRequestException("Không thể tự khóa tài khoản của chính mình");
        }

        User target = getEntityById(userId);
        if (!current.isSuperAdmin()) {
            if (target.getBranch() == null || !current.hasBranchAccess(target.getBranch().getId())) {
                throw new ForbiddenException("Không có quyền cập nhật nhân viên thuộc chi nhánh khác");
            }
            if (target.getRole() == Role.SUPER_ADMIN || target.getRole() == Role.BRANCH_MANAGER) {
                throw new ForbiddenException("Quản lý chi nhánh không thể khóa tài khoản quản trị viên");
            }
        }

        target.setActive(request.active());
        return toResponse(userRepository.save(target));
    }

    @Transactional(readOnly = true)
    public RbacMatrixResponse getRbacMatrix() {
        List<RbacMatrixResponse.PermissionInfo> permissions = Arrays.stream(Permission.values())
                .map(p -> new RbacMatrixResponse.PermissionInfo(p.name(), p.getGroup(), p.getLabel()))
                .toList();

        List<RbacMatrixResponse.RoleMatrixItem> roles = Arrays.stream(Role.values())
                .map(r -> new RbacMatrixResponse.RoleMatrixItem(
                        r,
                        r.getDisplayName(),
                        r.getDescription(),
                        r.getPermissions().stream().map(Permission::name).sorted().toList()
                ))
                .toList();

        return new RbacMatrixResponse(permissions, roles);
    }

    @Transactional(readOnly = true)
    public User getEntityById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
    }

    public UserResponse toResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getBranch() != null ? user.getBranch().getId() : null,
                user.getBranch() != null ? user.getBranch().getCode() : null,
                user.getBranch() != null ? user.getBranch().getName() : null,
                user.getUsername(),
                user.getEmail(),
                user.getFullName(),
                user.getRole(),
                user.isActive(),
                user.getCreatedAt()
        );
    }
}
