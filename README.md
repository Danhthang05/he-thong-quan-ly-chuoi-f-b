# KafeFlow — Hệ thống Quản lý Chuỗi F&B (POS & Đặt món qua QR thời gian thực)

Dự án gồm **Backend** (Spring Boot `3.5.16`, Java 17, PostgreSQL, Flyway, JWT, WebSocket/STOMP) và **Frontend** (React 18 + Vite + TypeScript + Tailwind CSS), được tổ chức theo **3 luồng sử dụng rõ ràng**:

1. **Khách hàng (`/qr/:qrSecret`)** — Không cần đăng nhập. Quét mã QR trên bàn để xem menu chi nhánh, chọn topping (JSONB), đặt món idempotent, theo dõi trạng thái và tạo mã thanh toán VietQR.
2. **Nhân viên (`/staff`)** — Thu ngân (`CASHIER`) & Bếp/Bar (`KITCHEN_STAFF`). Sơ đồ bàn POS, mở/hủy phiên bàn, thanh toán tiền mặt/VietQR và màn hình KDS xử lý đơn hàng.
3. **Admin (`/admin`)** — Chủ chuỗi (`SUPER_ADMIN`) & Quản lý chi nhánh (`BRANCH_MANAGER`). Báo cáo doanh thu, chi nhánh, bàn ăn & xoay vòng mã QR, thực đơn gốc, nhân viên.

## Cấu trúc thư mục
- `backend/` — Spring Boot Modular Monolith (`common`, `branch`, `table`, `menu`, `auth`, `user`, `session`, `order`, `realtime`, `payment`, `report`)
- `frontend/` — React + Vite + TypeScript SPA chia 3 luồng route với lazy-loading (`React.lazy`)
- `docs/architecture.md` — Sơ đồ ERD, thiết kế bảo mật và phân chia 3 luồng

## 1. Chạy Database PostgreSQL
Tạo database `DoAn` (không dấu, không khoảng trắng):
```powershell
psql -U postgres -h localhost -p 5432 -c "CREATE DATABASE \"DoAn\";"
```
*(Hoặc dùng `docker compose up -d` trong `backend/`.)*

## 2. Chạy Backend (`profile: dev`)
Trong thư mục `backend/`:
```powershell
$env:SPRING_PROFILES_ACTIVE = "dev"
$env:DB_URL = "jdbc:postgresql://localhost:5432/DoAn"
$env:DB_USERNAME = "postgres"
$env:DB_PASSWORD = "<mat-khau-postgres>"
.\mvnw.cmd spring-boot:run
```
- **Swagger UI:** `http://localhost:8080/swagger-ui.html` (đã nhóm theo `0. Auth`, `1. Customer`, `2. Staff`, `3. Admin`, `4. System` và có nút **Authorize JWT**).
- **Tài khoản mẫu (`profile: dev`):**
  - `admin` / `admin123` (`SUPER_ADMIN`)
  - `manager_hn` / `staff123` (`BRANCH_MANAGER`)
  - `cashier_hn` / `staff123` (`CASHIER`)
  - `kitchen_hn` / `staff123` (`KITCHEN_STAFF`)

## 3. Chạy Frontend
Trong thư mục `frontend/`:
```powershell
npm install
npm run dev
```
Truy cập `http://localhost:5173`. Vite đã cấu hình proxy `/api` và `/ws` về `http://localhost:8080`.

## 4. Lưu ý đổi tên thư mục dự án
Nếu đường dẫn thư mục gốc đang chứa tiếng Việt có dấu (`d:\Study\Đồ án`), hãy đóng IntelliJ / terminal rồi đổi tên thư mục thành `d:\Study\DoAn` để tránh lỗi với `mvnw.cmd` và các công cụ CLI trên Windows.
