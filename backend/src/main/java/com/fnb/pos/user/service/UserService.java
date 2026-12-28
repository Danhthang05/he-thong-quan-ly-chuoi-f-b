package com.fnb.pos.user.service;

import com.fnb.pos.auth.security.AuthenticatedUser;
import com.fnb.pos.auth.security.SecurityUtils;
import com.fnb.pos.branch.entity.Branch;
import com.fnb.pos.branch.service.BranchService;
import com.fnb.pos.common.exception.BadRequestException;
import com.fnb.pos.common.exception.ConflictException;
import com.fnb.pos.common.exception.ResourceNotFoundException;
import com.fnb.pos.user.dto.CreateUserRequest;
import com.fnb.pos.user.dto.UserResponse;
import com.fnb.pos.user.entity.Role;
import com.fnb.pos.user.entity.User;
import com.fnb.pos.user.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
        String username = request.username().trim().toLowerCase();
        String email = request.email().trim().toLowerCase();

        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new ConflictException("Username already exists: " + username);
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Email already exists: " + email);
        }

        Branch branch = null;
        if (request.role() == Role.SUPER_ADMIN) {
            if (request.branchId() != null) {
                throw new BadRequestException("SUPER_ADMIN must not be assigned to a specific branch");
            }
        } else {
            if (request.branchId() == null) {
                throw new BadRequestException("branchId is required for role " + request.role());
            }
            branch = branchService.getEntityById(request.branchId());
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
