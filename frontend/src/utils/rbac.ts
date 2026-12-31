import { Permission, Role } from '../types/api';

export const ROLE_META: Record<
  Role,
  { label: string; shortLabel: string; description: string; badgeClass: string }
> = {
  SUPER_ADMIN: {
    label: 'Chủ chuỗi (Super Admin)',
    shortLabel: 'Chủ chuỗi',
    description: 'Toàn quyền quản trị hệ thống, chi nhánh, thực đơn gốc, nhân sự & RBAC',
    badgeClass: 'bg-kf-plum text-kf-amber',
  },
  BRANCH_MANAGER: {
    label: 'Quản lý chi nhánh',
    shortLabel: 'Quản lý CN',
    description: 'Quản lý báo cáo, bàn & QR, thực đơn chi nhánh, POS/KDS và nhân sự trong chi nhánh',
    badgeClass: 'bg-kf-orange text-white',
  },
  CASHIER: {
    label: 'Thu ngân (POS)',
    shortLabel: 'Thu ngân',
    description: 'Sơ đồ bàn, mở/hủy phiên, theo dõi đơn hàng và thu tiền mặt / VietQR',
    badgeClass: 'bg-kf-green text-white',
  },
  KITCHEN_STAFF: {
    label: 'Bếp / Bar (KDS)',
    shortLabel: 'Bếp / Bar',
    description: 'Nhận đơn thời gian thực, cập nhật tiến độ nấu và báo hết món tại chi nhánh',
    badgeClass: 'bg-kf-crimson text-white',
  },
};

export const ROLE_PERMISSIONS_FALLBACK: Record<Role, Permission[]> = {
  SUPER_ADMIN: [
    'REPORT_VIEW',
    'BRANCH_VIEW',
    'BRANCH_MANAGE',
    'TABLE_VIEW',
    'TABLE_MANAGE',
    'TABLE_QR_ROTATE',
    'MENU_VIEW',
    'MENU_MANAGE',
    'BRANCH_MENU_MANAGE',
    'SESSION_VIEW',
    'SESSION_MANAGE',
    'ORDER_VIEW',
    'ORDER_STATUS_UPDATE',
    'PAYMENT_MANAGE',
    'USER_VIEW',
    'USER_MANAGE',
    'RBAC_VIEW',
  ],
  BRANCH_MANAGER: [
    'REPORT_VIEW',
    'BRANCH_VIEW',
    'TABLE_VIEW',
    'TABLE_MANAGE',
    'TABLE_QR_ROTATE',
    'MENU_VIEW',
    'BRANCH_MENU_MANAGE',
    'SESSION_VIEW',
    'SESSION_MANAGE',
    'ORDER_VIEW',
    'ORDER_STATUS_UPDATE',
    'PAYMENT_MANAGE',
    'USER_VIEW',
    'USER_MANAGE',
    'RBAC_VIEW',
  ],
  CASHIER: [
    'BRANCH_VIEW',
    'TABLE_VIEW',
    'MENU_VIEW',
    'BRANCH_MENU_MANAGE',
    'SESSION_VIEW',
    'SESSION_MANAGE',
    'ORDER_VIEW',
    'ORDER_STATUS_UPDATE',
    'PAYMENT_MANAGE',
  ],
  KITCHEN_STAFF: [
    'BRANCH_VIEW',
    'TABLE_VIEW',
    'MENU_VIEW',
    'BRANCH_MENU_MANAGE',
    'ORDER_VIEW',
    'ORDER_STATUS_UPDATE',
  ],
};

export function getEffectivePermissions(role: Role, explicit?: Permission[]): Permission[] {
  if (explicit && explicit.length > 0) {
    return explicit;
  }
  return ROLE_PERMISSIONS_FALLBACK[role] || [];
}
