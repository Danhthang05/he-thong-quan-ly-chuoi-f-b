package com.fnb.pos.auth.security;

import com.fnb.pos.user.entity.Permission;
import com.fnb.pos.user.entity.Role;
import com.fnb.pos.user.entity.User;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

public class AuthenticatedUser implements UserDetails {

    private final Long id;
    private final String username;
    private final String passwordHash;
    private final String fullName;
    private final Role role;
    private final Long branchId;
    private final String branchCode;
    private final String branchName;
    private final boolean active;

    public AuthenticatedUser(User user) {
        this.id = user.getId();
        this.username = user.getUsername();
        this.passwordHash = user.getPasswordHash();
        this.fullName = user.getFullName();
        this.role = user.getRole();
        this.branchId = user.getBranch() != null ? user.getBranch().getId() : null;
        this.branchCode = user.getBranch() != null ? user.getBranch().getCode() : null;
        this.branchName = user.getBranch() != null ? user.getBranch().getName() : null;
        this.active = user.isActive();
    }

    public AuthenticatedUser(
            Long id,
            String username,
            String fullName,
            Role role,
            Long branchId,
            String branchCode,
            String branchName
    ) {
        this.id = id;
        this.username = username;
        this.passwordHash = "";
        this.fullName = fullName;
        this.role = role;
        this.branchId = branchId;
        this.branchCode = branchCode;
        this.branchName = branchName;
        this.active = true;
    }

    public Long getId() {
        return id;
    }

    public String getFullName() {
        return fullName;
    }

    public Role getRole() {
        return role;
    }

    public Long getBranchId() {
        return branchId;
    }

    public String getBranchCode() {
        return branchCode;
    }

    public String getBranchName() {
        return branchName;
    }

    public boolean isSuperAdmin() {
        return role == Role.SUPER_ADMIN;
    }

    public boolean hasBranchAccess(Long targetBranchId) {
        return isSuperAdmin() || (branchId != null && branchId.equals(targetBranchId));
    }

    public List<String> getPermissionNames() {
        return role.getPermissions().stream()
                .map(Permission::name)
                .sorted()
                .toList();
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        List<GrantedAuthority> authorities = new ArrayList<>();
        authorities.add(new SimpleGrantedAuthority("ROLE_" + role.name()));
        for (Permission permission : role.getPermissions()) {
            authorities.add(new SimpleGrantedAuthority(permission.name()));
        }
        return authorities;
    }

    @Override
    public String getPassword() {
        return passwordHash;
    }

    @Override
    public String getUsername() {
        return username;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return active;
    }
}
