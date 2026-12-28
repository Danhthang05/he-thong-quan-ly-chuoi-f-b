# Hệ thống Quản lý Chuỗi F&B (POS & Đặt món tại bàn qua QR thời gian thực)

Backend xây dựng theo kiến trúc **Modular Monolith** bằng **Java 17**, **Spring Boot 3.5.16**, **PostgreSQL**, **Flyway**, và **Hibernate 6 JSONB**.

Hiện tại dự án đang ở **Tuần 1 (Nền móng)**:
- Schema PostgreSQL đầy đủ 10 bảng trong [V1__init_schema.sql](file:///d:/Study/Đồ%20án/backend/src/main/resources/db/migration/V1__init_schema.sql)
- Dữ liệu mẫu dev (chỉ nạp khi bật profile `dev`) trong [R__seed_dev_data.sql](file:///d:/Study/Đồ%20án/backend/src/main/resources/db/seed/R__seed_dev_data.sql)
- REST API CRUD cho Chi nhánh, Bàn ăn (kèm sinh/xoay vòng `qr_secret`), Danh mục, Thực đơn gốc (`modifiers_config` JSONB) và ghi đè thực đơn theo chi nhánh
- Swagger UI + Postman collection + Unit/WebMvc tests
- Tài liệu kiến trúc & ERD chi tiết: [architecture.md](file:///d:/Study/Đồ%20án/docs/architecture.md)

## 1. Yêu cầu môi trường
- **JDK 17+** (đã kiểm tra: Temurin `17.0.18`)
- **PostgreSQL 15+** (dịch vụ local `postgresql-x64-19` đang chạy; `psql.exe` tại `D:\Postgres\PG\bin\psql.exe`)
- Không cần cài Maven global — dùng sẵn Maven Wrapper (`.\mvnw.cmd`).

## 2. Tạo database PostgreSQL
Mở PowerShell và tạo database `fnb_pos` (nhập mật khẩu user `postgres` khi được hỏi):

```powershell
& "D:\Postgres\PG\bin\psql.exe" -U postgres -h localhost -p 5432 -c "CREATE DATABASE fnb_pos;"
```

*(Tùy chọn: nếu muốn chạy PostgreSQL qua Docker trên máy khác, dùng `docker compose up -d` trong thư mục `backend/`.)*

## 3. Cấu hình & chạy Backend (profile `dev`)
Mở PowerShell tại `d:\Study\Đồ án\backend`:

```powershell
$env:SPRING_PROFILES_ACTIVE = "dev"
$env:DB_URL = "jdbc:postgresql://localhost:5432/fnb_pos"
$env:DB_USERNAME = "postgres"
$env:DB_PASSWORD = "<mat-khau-postgres-cua-ban>"

.\mvnw.cmd spring-boot:run
```

Khi khởi động, Flyway sẽ tự động:
1. Chạy `V1__init_schema.sql` để tạo đủ 10 bảng, ràng buộc `CHECK`, index và partial unique index.
2. Chạy `R__seed_dev_data.sql` (vì đang bật profile `dev`) để tạo sẵn 2 chi nhánh (`HN-CG-01`, `HCM-Q1-01`), 12 bàn ăn, 4 danh mục, 8 món có JSONB modifiers và 2 override chi nhánh mẫu.

> **Lưu ý:** Dùng database riêng cho `dev` và `prod` vì profile `dev` kích hoạt script seed `R__seed_dev_data.sql`.

## 4. Kiểm thử API & Unit Tests
- **Swagger UI:** `http://localhost:8080/swagger-ui.html`
- **Health check:** `http://localhost:8080/actuator/health`
- **Postman collection:** import file [FNB-POS-Week1.postman_collection.json](file:///d:/Study/Đồ%20án/backend/postman/FNB-POS-Week1.postman_collection.json)
- **Chạy test (không cần bật DB):**

```powershell
cd "d:\Study\Đồ án\backend"
.\mvnw.cmd test
```

## 5. Danh sách API Tuần 1
| Module | Method | Endpoint | Mô tả |
|---|---|---|---|
| Branches | `POST` | `/api/v1/branches` | Tạo chi nhánh |
| Branches | `GET` | `/api/v1/branches?activeOnly=&page=&size=` | Danh sách chi nhánh (phân trang) |
| Branches | `GET/PUT/DELETE` | `/api/v1/branches/{id}` | Xem / cập nhật / ngưng hoạt động (soft) |
| Tables | `POST/GET` | `/api/v1/branches/{branchId}/tables` | Tạo bàn (tự sinh `qrSecret`) / danh sách bàn |
| Tables | `GET/PUT/DELETE` | `/api/v1/tables/{id}` | Xem / cập nhật / ngưng hoạt động bàn |
| Tables | `PATCH` | `/api/v1/tables/{id}/status` | Đổi trạng thái `EMPTY`/`OCCUPIED`/`RESERVED` |
| Tables | `POST` | `/api/v1/tables/{id}/rotate-qr` | Đổi `qrSecret` và tăng `qrVersion` |
| Categories | `POST/GET` | `/api/v1/categories` | Tạo / danh sách danh mục |
| Categories | `GET/PUT/DELETE` | `/api/v1/categories/{id}` | Xem / cập nhật / ngưng hoạt động |
| Menu Items | `POST/GET` | `/api/v1/menu-items` | Tạo / danh sách món (kèm JSONB `modifiersConfig`) |
| Menu Items | `GET/PUT/DELETE` | `/api/v1/menu-items/{id}` | Xem / cập nhật / tạm ngưng món |
| Branch Menu | `GET` | `/api/v1/branches/{branchId}/menu` | Thực đơn thực tế của chi nhánh (đã gộp override) |
| Branch Menu | `PUT` | `/api/v1/branches/{branchId}/menu/{menuItemId}` | Bật/tắt hết món hoặc ghi đè giá riêng chi nhánh |

## 6. Bước tiếp theo (Tuần 2)
- Thêm `spring-boot-starter-security` + JWT + RBAC đa chi nhánh cho bảng `users`
- API mở/đóng `table_sessions`, xác thực QR và sinh `session_token` động
- API gọi món `POST /api/v1/orders` với `@Transactional`, validate lựa chọn theo `modifiers_config` JSONB, tính giá từ DB và `idempotency_key`
