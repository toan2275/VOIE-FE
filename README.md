# VOIE-FE — Vietnamese Order Information Extraction Frontend

Angular 15 frontend for **VOIE (Vietnamese Order Information Extraction & HITL Draft Order System)**, built with the same architecture, strict TypeScript conventions, security model, and Emerald design system as `WH-FE` (`WareHouseSystem-FE`), and integrated directly with `VOIE-BE`.

## Kiến trúc tương đồng WH-FE

- **Angular 15.2.x** (`NgModule` architecture, strict TypeScript + strict property access guards)
- **Runtime Configuration**: `src/assets/env.js` (`window.__env.API_URL`, generated in Docker via `env.template.js` + `envsubst`) consumed through `src/environments/BaseURL.ts` (`BaseURL.API_URL`, mặc định `http://localhost:8080/api/v1/`)
- **Security & Auth**:
  - `JwtInterceptor`: đính kèm `Authorization: Bearer <token>`, loại trừ các route auth public (`/auth/login`, `/auth/register`, `/auth/refresh-token`), và tự động refresh token khi gặp `401`
  - `ErrorInterceptor`: gom lỗi chuẩn sang `ApiErrorService` + `ToastrService`
  - `AuthGuard` & `GuestGuard`: bảo vệ route theo trạng thái đăng nhập và danh sách quyền `route.data['permissions']`
  - `HasAnyPermissionDirective`: standalone directive ẩn/hiện phần tử UI theo quyền hiệu lực từ `/auth/my-permissions`
  - `TokenExpiryService`: cảnh báo và xử lý hết hạn phiên JWT
- **Layout & Theme**:
  - Shell layout `SidebarComponent` (collapsible) + `HeaderComponent` + `FooterComponent` + `ToastrComponent`
  - Bộ màu Emerald (`#047857`) & stylesheet dùng chung (`src/styles/shared-colors.css`, `voie-components.css`, `voie-pages.css`)

## Các trang chức năng

| Route | Quyền yêu cầu | Mô tả |
| :--- | :--- | :--- |
| `/`, `/home`, `/login`, `/register` | Public (`GuestGuard`) | Trang giới thiệu, đăng nhập, đăng ký |
| `/dashboard` | Authenticated | Tổng quan hệ thống, trạng thái Health/LLM, biểu đồ Benchmark & đơn nháp |
| `/workbench` | `PERM_ORDER_EXTRACT` | Trình trích xuất đơn hàng đa lượt (Pancake UI), highlight evidence spans, override trace, HITL & lưu Draft Order |
| `/compare` | `PERM_ORDER_EXTRACT` | So sánh song song M1 (NER), M2 (Rule+Norm), M3 (Hybrid+Merger) |
| `/llm-assistant` | `PERM_ORDER_EXTRACT` | Chuẩn hóa slang/teencode, gợi ý câu hỏi CSKH và kiểm tra trạng thái LLM |
| `/orders` | `PERM_ORDER_READ` | Danh sách đơn hàng nháp, lọc trạng thái, xem evidence & xác nhận/từ chối HITL |
| `/catalog` | `PERM_CATALOG_READ` | Quản lý SKU sản phẩm, danh mục, bảng màu và bảng size (`PERM_CATALOG_UPDATE` cho thao tác thêm/cập nhật) |
| `/benchmarks` | Authenticated | Bảng tổng hợp kết quả thực nghiệm (`test_independent`, `test_internal`, `val`) |
| `/account/profile` | Authenticated | Thông tin JWT, danh sách quyền RBAC & công cụ kiểm tra quyền `/auth/check-permission` |
| `/account/change-password` | Authenticated | Đổi mật khẩu (`/auth/change-password`) |
| `/account/settings` | Authenticated | Cấu hình mặc định Workbench/LLM cục bộ & kiểm tra kết nối `VOIE-BE` |

## Tài khoản kiểm thử (VOIE-BE Dev Seed)

Khi `VOIE-BE` chạy với dữ liệu Flyway seed:
- **Admin**: `admin` / `Admin@123` (toàn quyền: `PERM_CATALOG_READ`, `PERM_CATALOG_UPDATE`, `PERM_ORDER_READ`, `PERM_ORDER_CREATE`, `PERM_ORDER_REVIEW`, `PERM_ORDER_EXTRACT`, `PERM_USER_READ`, `PERM_ADMIN_MANAGE`)
- **Staff**: `staff` / `Staff@123` (quyền nhân viên CSKH: `PERM_CATALOG_READ`, `PERM_ORDER_READ`, `PERM_ORDER_CREATE`, `PERM_ORDER_REVIEW`, `PERM_ORDER_EXTRACT`; không có `PERM_CATALOG_UPDATE`)

## Lệnh chạy & kiểm thử

```bash
npm install
npm start        # http://localhost:4200 (kết nối VOIE-BE tại http://localhost:8080/api/v1/)
npm run build    # Production build
npm test         # Karma/Jasmine unit tests
```
