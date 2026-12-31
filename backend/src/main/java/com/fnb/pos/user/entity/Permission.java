package com.fnb.pos.user.entity;

public enum Permission {
    REPORT_VIEW("Báo cáo", "Xem báo cáo doanh thu & món bán chạy"),
    BRANCH_VIEW("Chi nhánh", "Xem danh sách chi nhánh"),
    BRANCH_MANAGE("Chi nhánh", "Tạo, sửa & quản lý chi nhánh"),
    TABLE_VIEW("Bàn ăn", "Xem sơ đồ bàn"),
    TABLE_MANAGE("Bàn ăn", "Tạo, sửa & cấu hình bàn ăn"),
    TABLE_QR_ROTATE("Bàn ăn", "Xoay vòng mã QR bàn"),
    MENU_VIEW("Thực đơn", "Xem thực đơn & danh mục"),
    MENU_MANAGE("Thực đơn", "Quản lý thực đơn gốc & danh mục"),
    BRANCH_MENU_MANAGE("Thực đơn", "Bật/tắt hết món & chỉnh giá theo chi nhánh"),
    SESSION_VIEW("Vận hành POS", "Xem phiên bàn đang mở"),
    SESSION_MANAGE("Vận hành POS", "Mở phiên & hủy phiên bàn"),
    ORDER_VIEW("Bếp & Đơn hàng", "Xem danh sách đơn hàng / KDS"),
    ORDER_STATUS_UPDATE("Bếp & Đơn hàng", "Cập nhật trạng thái nấu & hoàn thành món"),
    PAYMENT_MANAGE("Thanh toán", "Thu tiền mặt, tạo VietQR & xác nhận thanh toán"),
    USER_VIEW("Nhân sự & RBAC", "Xem danh sách nhân viên"),
    USER_MANAGE("Nhân sự & RBAC", "Tạo nhân viên, đổi vai trò & khóa tài khoản"),
    RBAC_VIEW("Nhân sự & RBAC", "Xem ma trận phân quyền RBAC");

    private final String group;
    private final String label;

    Permission(String group, String label) {
        this.group = group;
        this.label = label;
    }

    public String getGroup() {
        return group;
    }

    public String getLabel() {
        return label;
    }
}
