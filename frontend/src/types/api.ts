export type Role = 'SUPER_ADMIN' | 'BRANCH_MANAGER' | 'CASHIER' | 'KITCHEN_STAFF';
export type Permission =
  | 'REPORT_VIEW'
  | 'BRANCH_VIEW'
  | 'BRANCH_MANAGE'
  | 'TABLE_VIEW'
  | 'TABLE_MANAGE'
  | 'TABLE_QR_ROTATE'
  | 'MENU_VIEW'
  | 'MENU_MANAGE'
  | 'BRANCH_MENU_MANAGE'
  | 'SESSION_VIEW'
  | 'SESSION_MANAGE'
  | 'ORDER_VIEW'
  | 'ORDER_STATUS_UPDATE'
  | 'PAYMENT_MANAGE'
  | 'USER_VIEW'
  | 'USER_MANAGE'
  | 'RBAC_VIEW';
export type TableStatus = 'EMPTY' | 'OCCUPIED' | 'RESERVED';
export type SessionStatus = 'OPEN' | 'PENDING_PAYMENT' | 'PAID' | 'CANCELLED';
export type OrderStatus = 'PENDING' | 'COOKING' | 'DONE' | 'CANCELLED';
export type PaymentMethod = 'CASH' | 'VIETQR';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  errorCode?: string;
  timestamp?: string;
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface AuthUser {
  accessToken?: string;
  token?: string;
  tokenType?: string;
  userId: number;
  username: string;
  fullName: string;
  role: Role;
  branchId: number | null;
  branchCode: string | null;
  branchName: string | null;
  permissions?: Permission[];
}

export interface RbacPermissionInfo {
  code: Permission;
  group: string;
  label: string;
}

export interface RbacRoleMatrixItem {
  role: Role;
  displayName: string;
  description: string;
  permissions: Permission[];
}

export interface RbacMatrixResponse {
  permissions: RbacPermissionInfo[];
  roles: RbacRoleMatrixItem[];
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  fullName: string;
  branchId: number;
  role: 'CASHIER' | 'KITCHEN_STAFF';
}

export interface Branch {
  id: number;
  code: string;
  name: string;
  address?: string;
  phone?: string;
  active: boolean;
}

export interface DiningTable {
  id: number;
  branchId: number;
  branchCode?: string;
  branchName?: string;
  tableCode?: string;
  tableName?: string;
  tableNumber?: string;
  capacity: number;
  status: TableStatus;
  qrSecret: string;
  qrVersion: number;
  qrUrl?: string;
  active: boolean;
}

export interface Category {
  id: number;
  name: string;
  slug?: string;
  sortOrder: number;
  active: boolean;
}

export interface ModifierOption {
  code?: string;
  label?: string;
  name?: string;
  priceDelta: number;
  defaultSelected?: boolean;
}

export interface ModifierGroup {
  code?: string;
  name: string;
  required: boolean;
  minSelect?: number;
  maxSelect?: number;
  multiSelect?: boolean;
  options: ModifierOption[];
}

export interface MenuItem {
  id: number;
  categoryId: number;
  categoryName?: string;
  sku?: string;
  name: string;
  description?: string;
  basePrice: number;
  imageUrl?: string;
  available: boolean;
  sortOrder?: number;
  modifiersConfig: ModifierGroup[];
  ingredients?: string | null;
  spices?: string | null;
  allergens?: string | null;
  calories?: number | null;
  prepTimeMinutes?: number | null;
  spicyLevel?: number;
}

export interface BranchMenuItem {
  branchId?: number;
  menuItemId: number;
  categoryId: number;
  categoryName?: string;
  sku?: string;
  name: string;
  description?: string;
  basePrice: number;
  effectivePrice: number;
  imageUrl?: string;
  available?: boolean;
  globalAvailable?: boolean;
  branchAvailable?: boolean | null;
  effectiveAvailable?: boolean;
  priceOverride: number | null;
  modifiersConfig: ModifierGroup[];
  ingredients?: string | null;
  spices?: string | null;
  allergens?: string | null;
  calories?: number | null;
  prepTimeMinutes?: number | null;
  spicyLevel?: number;
}

export interface QrResolveResponse {
  tableId: number;
  tableCode?: string;
  tableName?: string;
  tableNumber?: string;
  branchId: number;
  branchCode?: string;
  branchName: string;
  tableStatus?: TableStatus;
  sessionOpen?: boolean;
  hasActiveSession?: boolean;
  sessionToken: string | null;
  sessionStatus: SessionStatus | null;
}

export interface SelectedOption {
  groupCode?: string;
  groupName: string;
  optionCode?: string;
  optionName?: string;
  optionLabel?: string;
  priceDelta: number;
}

export interface OrderItem {
  id: number;
  menuItemId: number;
  itemNameSnapshot?: string;
  itemName?: string;
  quantity: number;
  unitPrice: number;
  selectedOptions: SelectedOption[];
  optionsPrice: number;
  lineTotal: number;
  itemStatus: OrderStatus;
  note?: string;
  createdAt?: string;
}

export interface Order {
  id: number;
  sessionId: number;
  tableId: number;
  tableNumber?: string;
  tableCode?: string;
  tableName?: string;
  orderNumber?: string;
  branchId: number;
  roundNo?: number;
  status: OrderStatus;
  totalAmount: number;
  note?: string;
  createdAt?: string;
  updatedAt?: string;
  items: OrderItem[];
}

export interface TableSession {
  id: number;
  tableId: number;
  tableCode?: string;
  tableName?: string;
  tableNumber?: string;
  branchId: number;
  branchCode?: string;
  branchName: string;
  sessionToken: string;
  status: SessionStatus;
  guestCount: number;
  runningTotal?: number;
  totalAmount?: number;
  openedAt: string;
  expiresAt?: string;
  closedAt?: string;
  orders: Order[];
}

export interface Payment {
  id: number;
  sessionId: number;
  branchId: number;
  tableCode?: string;
  tableName?: string;
  tableNumber?: string;
  paymentReference: string;
  paymentMethod: PaymentMethod;
  expectedAmount: number;
  paidAmount: number;
  status: PaymentStatus;
  vietqrImageUrl?: string;
  vietqrPayload?: string;
  bankName?: string;
  accountNo?: string;
  accountName?: string;
  paidAt?: string;
}

export interface StaffUser {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: Role;
  branchId: number | null;
  branchCode: string | null;
  branchName: string | null;
  active: boolean;
}

export interface RevenueSummary {
  branchId: number | null;
  fromDate?: string;
  toDate?: string;
  totalRevenue: number;
  paidPaymentsCount: number;
  averageBillValue?: number;
  cashRevenue?: number;
  vietqrRevenue?: number;
}

export interface DailyRevenuePoint {
  date: string;
  totalRevenue: number;
  orderCount: number;
}

export interface TopSellingItem {
  menuItemId: number;
  itemName: string;
  totalQuantity: number;
  totalRevenue: number;
}

export interface StaffCallAlert {
  sessionId: number;
  sessionToken: string;
  tableId: number;
  tableCode: string;
  tableName: string;
  reason: string;
  requestedAt: string;
}

export function getTableDisplay(obj?: { tableCode?: string; tableName?: string; tableNumber?: string } | null): string {
  if (!obj) return 'Bàn';
  return obj.tableName || obj.tableNumber || obj.tableCode || 'Bàn';
}

export function getSessionTotal(session?: TableSession | null): number {
  if (!session) return 0;
  return session.runningTotal ?? session.totalAmount ?? 0;
}

export function getPaymentQrUrl(payment?: Payment | null): string | undefined {
  if (!payment) return undefined;
  return payment.vietqrImageUrl || payment.vietqrPayload;
}
