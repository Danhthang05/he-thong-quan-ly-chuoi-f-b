package com.fnb.pos.user.dto;

import com.fnb.pos.user.entity.Role;

import java.util.List;

public record RbacMatrixResponse(
        List<PermissionInfo> permissions,
        List<RoleMatrixItem> roles
) {
    public record PermissionInfo(
            String code,
            String group,
            String label
    ) {
    }

    public record RoleMatrixItem(
            Role role,
            String displayName,
            String description,
            List<String> permissions
    ) {
    }
}
