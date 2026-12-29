export type Role = 'SUPER_ADMIN' | 'BRANCH_MANAGER' | 'CASHIER' | 'KITCHEN_STAFF';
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
  branchName?: string;
  tableNumber: string;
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
  sortOrder: number;
  active: boolean;
}

export interface ModifierOption {
  code?: string;
  name: string;
  priceDelta: number;
}

export interface ModifierGroup {
  code?: string;
  name: string;
  required: boolean;
  multiSelect: boolean;
  options: ModifierOption[];
}

export interface MenuItem {
  id: number;
  categoryId: number;
  categoryName?: string;
  name: string;
  description?: string;
  basePrice: number;
  imageUrl?: string;
  available: boolean;
  modifiersConfig: ModifierGroup[];
}

export interface BranchMenuItem {
  menuItemId: number;
  categoryId: number;
  categoryName?: string;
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
}

export interface QrResolveResponse {
  tableId: number;
  tableNumber: string;
  branchId: number;
  branchName: string;
  tableStatus: TableStatus;
  hasActiveSession: boolean;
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
  tableNumber: string;
  branchId: number;
  branchName: string;
  sessionToken: string;
  status: SessionStatus;
  guestCount: number;
  totalAmount: number;
  openedAt: string;
  closedAt?: string;
  orders: Order[];
}

export interface Payment {
  id: number;
  sessionId: number;
  branchId: number;
  tableNumber: string;
  paymentReference: string;
  paymentMethod: PaymentMethod;
  expectedAmount: number;
  paidAmount: number;
  status: PaymentStatus;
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
  fromDate: string;
  toDate: string;
  totalRevenue: number;
  paidPaymentsCount: number;
  averageBillValue: number;
  cashRevenue: number;
  vietqrRevenue: number;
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
