package com.fnb.pos.user.entity;

import java.util.Collections;
import java.util.EnumSet;
import java.util.Set;

public enum Role {
    SUPER_ADMIN(
            "Chủ chuỗi",
            "Toàn quyền quản trị hệ thống, chi nhánh, thực đơn gốc, nhân sự và phân quyền RBAC",
            EnumSet.allOf(Permission.class)
    ),
    BRANCH_MANAGER(
            "Quản lý chi nhánh",
            "Quản lý báo cáo, bàn ăn, xoay QR, thực đơn chi nhánh, POS/KDS và nhân sự thuộc chi nhánh",
            EnumSet.of(
                    Permission.REPORT_VIEW,
                    Permission.BRANCH_VIEW,
                    Permission.TABLE_VIEW,
                    Permission.TABLE_MANAGE,
                    Permission.TABLE_QR_ROTATE,
                    Permission.MENU_VIEW,
                    Permission.BRANCH_MENU_MANAGE,
                    Permission.SESSION_VIEW,
                    Permission.SESSION_MANAGE,
                    Permission.ORDER_VIEW,
                    Permission.ORDER_STATUS_UPDATE,
                    Permission.PAYMENT_MANAGE,
                    Permission.USER_VIEW,
                    Permission.USER_MANAGE,
                    Permission.RBAC_VIEW
            )
    ),
    CASHIER(
            "Thu ngân (POS)",
            "Quản lý sơ đồ bàn, mở/hủy phiên, theo dõi đơn hàng và thu tiền mặt / VietQR",
            EnumSet.of(
                    Permission.BRANCH_VIEW,
                    Permission.TABLE_VIEW,
                    Permission.MENU_VIEW,
                    Permission.BRANCH_MENU_MANAGE,
                    Permission.SESSION_VIEW,
                    Permission.SESSION_MANAGE,
                    Permission.ORDER_VIEW,
                    Permission.ORDER_STATUS_UPDATE,
                    Permission.PAYMENT_MANAGE
            )
    ),
    KITCHEN_STAFF(
            "Bếp / Bar (KDS)",
            "Nhận đơn hàng thời gian thực, cập nhật tiến độ nấu và báo hết món tại chi nhánh",
            EnumSet.of(
                    Permission.BRANCH_VIEW,
                    Permission.TABLE_VIEW,
                    Permission.MENU_VIEW,
                    Permission.BRANCH_MENU_MANAGE,
                    Permission.ORDER_VIEW,
                    Permission.ORDER_STATUS_UPDATE
            )
    );

    private final String displayName;
    private final String description;
    private final Set<Permission> permissions;

    Role(String displayName, String description, Set<Permission> permissions) {
        this.displayName = displayName;
        this.description = description;
        this.permissions = Collections.unmodifiableSet(permissions);
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getDescription() {
        return description;
    }

    public Set<Permission> getPermissions() {
        return permissions;
    }

    public boolean hasPermission(Permission permission) {
        return permissions.contains(permission);
    }
}
