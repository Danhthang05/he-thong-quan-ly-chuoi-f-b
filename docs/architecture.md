# Kiến trúc hệ thống & Thiết kế dữ liệu

## 1. Mô hình tổng thể
- **Backend:** Modular Monolith (`Spring Boot 3.5.16`, `Java 17`, `PostgreSQL`, `Flyway`, `Hibernate 6 JSONB`, `JWT`, `WebSocket/STOMP`).
- **Frontend:** Single Page App (`React 18 + Vite + TypeScript + Tailwind CSS`) tách 3 luồng route với code-splitting (`React.lazy`).

### Phân chia 3 luồng sử dụng
| Luồng | Route Frontend | Swagger Tag | Vai trò |
|---|---|---|---|
| **Khách hàng** | `/qr/:qrSecret` (alias `/order/:qrSecret`) | `1. Customer - QR Ordering` | Public (dùng `qrSecret` & `sessionToken`) |
| **Nhân viên** | `/staff` (POS & KDS) | `2. Staff - Table Sessions`, `Orders & KDS`, `Payments` | `CASHIER`, `KITCHEN_STAFF` |
| **Admin** | `/admin` | `3. Admin - Branches`, `Dining Tables & QR`, `Categories`, `Master Menu`, `Branch Menu`, `Users & RBAC`, `Reports` | `SUPER_ADMIN`, `BRANCH_MANAGER` |

## 2. Các module Backend
- `common` — `ApiResponse`, `PageResponse`, `BaseAuditableEntity`, `GlobalExceptionHandler`, `CorsConfig`, `OpenApiConfig` (Bearer JWT).
- `auth` — JWT login (`POST /api/v1/auth/login`, `GET /api/v1/auth/me`), `SecurityConfig`, `JwtAuthenticationFilter`, `SecurityUtils`.
- `user` — Quản lý nhân viên và RBAC theo chi nhánh.
- `branch` — Quản lý chi nhánh chuỗi.
- `table` — Quản lý bàn ăn, trạng thái và xoay vòng `qr_secret`.
- `menu` — Danh mục, món ăn gốc (`modifiers_config` JSONB) và ghi đè theo chi nhánh (`branch_menu_items`).
- `session` — API public QR cho khách & API mở/hủy phiên bàn cho nhân viên.
- `order` — Đặt món `@Transactional` + `idempotency_key`, KDS theo chi nhánh.
- `realtime` — WebSocket STOMP (`/ws`) đẩy sự kiện tới `/topic/branch/{branchId}/kitchen`, `/topic/branch/{branchId}/cashier` và `/topic/session/{sessionToken}`.
- `payment` — Thanh toán tiền mặt, sinh mã VietQR động và webhook đối soát idempotent.
- `report` — Thống kê doanh thu tổng quan, doanh thu theo ngày và top món bán chạy (`/api/v1/reports/**`).

## 3. Sơ đồ ERD cốt lõi (`V1__init_schema.sql` + `V2__branch_menu_items_integrity.sql`)
```mermaid
erDiagram
    branches ||--o{ users : employs
    branches ||--o{ dining_tables : has
    branches ||--o{ branch_menu_items : overrides
    menu_items ||--o{ branch_menu_items : overridden_by
    categories ||--o{ menu_items : groups
    dining_tables ||--o{ table_sessions : hosts
    users ||--o{ table_sessions : opens
    table_sessions ||--o{ orders : contains
    orders ||--o{ order_items : details
    menu_items ||--o{ order_items : ordered_as
    table_sessions ||--o{ payments : settled_by
    users ||--o{ payments : confirms
```

## 4. Điểm nhấn kỹ thuật & Bảo mật
1. **Tiền tệ `BIGINT` (VND)** — tránh sai số dấu phẩy động.
2. **RBAC + Branch Scoping** — toàn bộ controller đã gắn `@PreAuthorize`; dữ liệu theo chi nhánh được chặn qua `SecurityUtils.requireBranchAccess(...)` và `resolveBranchScope(...)`.
3. **Partial Unique Index** — `uq_active_session_per_table` (tối đa 1 phiên đang mở/bàn) và `uq_paid_payment_per_session` (tối đa 1 thanh toán `PAID`/phiên).
4. **Idempotency** — `orders.idempotency_key UNIQUE`, `payments.payment_reference UNIQUE`, `payments.provider_tx_id UNIQUE`.
5. **Tách đôi token QR** — `dining_tables.qr_secret` cố định trên bàn (xoay được khi lộ) và `table_sessions.session_token` động chỉ sống trong phiên.
