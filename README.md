# VOIE-FE — Angular 15 Modular Skeleton + Auth Starter

Frontend Angular 15 cho hệ thống **VOIE Portal**, cấu trúc đồng bộ theo chuẩn **WH-FE (`WareHouseSystem-FE`)** và kết nối trực tiếp tới `VOIE-BE`.

## Kiến trúc hiện tại

- **Xác thực & Phân quyền hoạt động thật**:
  - `LoginComponent` (`/login`), `RegisterComponent` (`/register`), `ChangePasswordComponent` (`/account/change-password`)
  - Đăng xuất (`AuthService.logout()`) gọi `POST /api/v1/auth/logout` thu hồi JWT Access Token trên Redis + xóa session local
  - `JwtInterceptor`, `ErrorInterceptor` (tự làm mới token khi `401`, loại trừ các route `/auth/*`), `AuthGuard`, `GuestGuard`, `HasAnyPermissionDirective`, `TokenExpiryService`
  - Nút điền nhanh tài khoản mẫu `admin` / `staff` được điều khiển qua biến môi trường `ENABLE_DEMO_LOGIN` trong [env.js](src/assets/env.js) (mặc định tắt ở `env.template.js` khi build production)
- **Bộ khung 17 Module Skeleton** (sử dụng chung `ModuleScaffoldComponent` + `Service` + `DTO` đồng bộ với các controller bên `VOIE-BE`):
  - Dashboard (`/dashboard`), Báo cáo (`/reports`), Benchmarks (`/benchmarks`)
  - Chốt đơn Pancake (`/workbench`), Hộp thư hội thoại (`/inbox`), Bài đăng & Comment AI (`/sale-posts`), So sánh M1/M2/M3 (`/compare`), Trợ lý LLM (`/llm-assistant`), Dữ liệu HITL (`/hitl-feedback`)
  - Đơn hàng nháp (`/orders`), Khách hàng CRM (`/customers`), Catalog (`/catalog`), Biến thể & Tồn kho (`/catalog-variants`)
  - Quản lý người dùng (`/users`), Phân quyền RBAC (`/rbac`), Kết nối Kênh & Webhook (`/channels`), Nhật ký thao tác (`/audit-logs`), Hồ sơ (`/account/profile`), Cài đặt (`/account/settings`)

## Tài khoản kiểm thử (VOIE-BE Seed)
- **Admin**: `admin` / `Admin@123`
- **Staff**: `staff` / `Staff@123`

## Lệnh chạy & kiểm thử

```bash
npm install --legacy-peer-deps
npm start                                        # http://localhost:4200
npm run build                                    # Production build
npx ng test --watch=false --browsers=ChromeHeadless
```
