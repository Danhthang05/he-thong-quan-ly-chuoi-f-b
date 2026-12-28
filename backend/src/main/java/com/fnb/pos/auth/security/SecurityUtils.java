package com.fnb.pos.auth.security;

import com.fnb.pos.common.exception.ForbiddenException;
import com.fnb.pos.common.exception.UnauthorizedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class SecurityUtils {

    private SecurityUtils() {
    }

    public static AuthenticatedUser getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof AuthenticatedUser user)) {
            throw new UnauthorizedException("Authentication required");
        }
        return user;
    }

    public static void requireBranchAccess(AuthenticatedUser user, Long branchId) {
        if (!user.hasBranchAccess(branchId)) {
            throw new ForbiddenException("Access denied for branch id: " + branchId);
        }
    }

    public static Long resolveBranchScope(AuthenticatedUser user, Long requestedBranchId) {
        if (user.isSuperAdmin()) {
            return requestedBranchId;
        }
        if (requestedBranchId != null && !requestedBranchId.equals(user.getBranchId())) {
            throw new ForbiddenException("Access denied for branch id: " + requestedBranchId);
        }
        return user.getBranchId();
    }
}
