# Kiến trúc hệ thống & Thiết kế dữ liệu

## 1. Mô hình kiến trúc: Modular Monolith
Một mã nguồn Java Spring Boot (`3.5.16`, Java 17) chia rõ module theo nghiệp vụ:

- `common` — `ApiResponse`, `PageResponse`, `BaseAuditableEntity`, `GlobalExceptionHandler`, CORS, OpenAPI
- `branch` — Quản lý chi nhánh chuỗi (`branches`) *(Tuần 1)*
- `table` — Quản lý bàn ăn, trạng thái, sinh và xoay vòng `qr_secret` *(Tuần 1)*
- `menu` — Danh mục, món ăn gốc kèm `modifiers_config` (PostgreSQL `JSONB`), ghi đè giá/tình trạng theo chi nhánh *(Tuần 1)*
- `auth` / `user` — Spring Security + JWT + RBAC đa chi nhánh *(Tuần 2)*
- `session` — Mở/đóng phiên bàn, cấp `session_token`, chống gọi gian lận *(Tuần 2)*
- `order` — Tạo đơn gọi món `@Transactional`, kiểm tra `idempotency_key` *(Tuần 2)*
- `realtime` — WebSocket + STOMP đẩy event Bếp (`/topic/branch/{id}/kitchen`), Thu ngân, Khách (`/topic/session/{token}`) *(Tuần 3)*
- `payment` — Gom bill, VietQR NAPAS, đối soát webhook idempotent *(Tuần 4)*
- `report` — Doanh thu theo ngày / chi nhánh / món bán chạy *(Tuần 4)*

## 2. Sơ đồ ERD cốt lõi (`V1__init_schema.sql`)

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

## 3. Các cải tiến kỹ thuật đã đưa vào ngay từ V1
1. **Bổ sung bảng `users` kèm ràng buộc RBAC**: `SUPER_ADMIN` có `branch_id IS NULL`; các vai trò chi nhánh bắt buộc có `branch_id`.
2. **Bổ sung `branch_menu_items`**: tách thực đơn gốc (`menu_items`) khỏi trạng thái hết món / giá riêng từng chi nhánh.
3. **Tiền tệ kiểu `BIGINT` (VND)**: tuyệt đối tránh `FLOAT`/`DOUBLE` để không sai số khi cộng bill và đối soát VietQR.
4. **Snapshot trên `order_items`**: lưu `item_name_snapshot`, `unit_price`, `options_price`, `line_total` (kèm CHECK constraint) để sửa thực đơn không làm lệch hóa đơn cũ.
5. **Chống lỗi đồng thời ngay ở tầng PostgreSQL**:
   - Partial unique index `uq_active_session_per_table`: mỗi bàn tối đa 1 phiên `OPEN` hoặc `PENDING_PAYMENT`.
   - Partial unique index `uq_paid_payment_per_session`: mỗi phiên tối đa 1 giao dịch `PAID`.
   - Optimistic locking `@Version` trên `dining_tables` và `table_sessions`.
6. **Chống gọi trùng & đối soát webhook**: `orders.idempotency_key UNIQUE`, `payments.payment_reference UNIQUE`, `payments.provider_tx_id UNIQUE`.
7. **Tách rõ 2 loại token QR**:
   - `dining_tables.qr_secret` (kèm `qr_version`): mã dán bàn cố định, có API xoay vòng ngay khi bị lộ.
   - `table_sessions.session_token`: token động chỉ sống trong phiên ngồi, vô hiệu hóa ngay khi thanh toán xong.

## 4. Lộ trình 4 tuần
- **Tuần 1 (Hoàn tất khung nền)**: Spring Boot + PostgreSQL + Flyway V1 + Seed dev + CRUD `branches`, `dining_tables`, `categories`, `menu_items` (JSONB), `branch_menu_items` + Swagger + Postman + Unit/WebMvc Tests.
- **Tuần 2**: Spring Security + JWT + RBAC, mở/đóng `table_sessions`, xác thực QR, API gọi món `@Transactional` + `idempotency_key`.
- **Tuần 3**: WebSocket STOMP + phân quyền topic theo chi nhánh/phiên, Frontend React + Vite + TypeScript (3 màn hình: Khách QR mobile, KDS Bếp, Thu ngân/Admin).
- **Tuần 4**: Sinh mã VietQR động, giả lập webhook thanh toán idempotent, Dashboard doanh thu, đóng gói deploy demo.
