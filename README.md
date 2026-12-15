# VOIE-FE — Angular 15 Workspace (Pancake AI + M3 Extraction)

Frontend Angular 15 cho hệ thống **VOIE Portal**, đồng bộ kiến trúc với `VOIE-BE` và hỗ trợ chuyển đổi sáng/tối + màu nhấn tùy chỉnh qua `--voie-*` tokens.

## Kiến trúc hiện tại

- **Xác thực & Phân quyền**:
  - `LoginComponent` (`/login`), `RegisterComponent` (`/register`), `ChangePasswordComponent` (`/account/change-password`)
  - Đăng xuất (`AuthService.logout()`) gọi `POST /api/v1/auth/logout` thu hồi JWT Access Token trên Redis + xóa session local
  - `JwtInterceptor`, `ErrorInterceptor`, `AuthGuard`, `GuestGuard`, `HasAnyPermissionDirective`, `TokenExpiryService`
- **Module trung tâm — VOIE Pancake AI (`/workbench`)**:
  - Gộp hoàn chỉnh **Hộp thư hội thoại** (`/inbox` → redirect `/workbench`) và **Trợ lý LLM & CSKH** (`/llm-assistant` → redirect `/workbench`) vào **4 khu vực thống nhất** chạy dữ liệu DB thật:
    1. **1. Khách hàng**: Danh sách phiên hội thoại Pancake lưu DB, bộ lọc trạng thái, đếm tin chưa đọc (`unread_count`), `+ Tạo hội thoại`.
    2. **2. Hội thoại**: Lượt nhắn `CUSTOMER`/`STAFF`, chọn lượt cần phân tích, thanh **AI gợi ý trả lời**, ô soạn thảo hỗ trợ ghi nhận tin khách (`CUSTOMER`) và trả lời (`STAFF`).
    3. **3. AI hỗ trợ**: Phân tách rạch ròi **Trợ lý LLM & CSKH** (hiểu ý định, tư vấn sản phẩm Catalog, tóm tắt, gợi ý phản hồi, công cụ chuẩn hóa M2 & Offset Map) và **AI trích xuất M3** (`M3_hybrid_ner_norm` — 9 thực thể, đổi ý nhiều lượt, `CANCEL_INTENT`).
    4. **4. Đơn hàng nháp**: Chỉnh sửa dòng sản phẩm, tự tra cứu khách quen CRM theo SĐT và lưu đơn nháp (`POST /api/v1/orders`) liên kết về hội thoại (`CONVERTED_TO_ORDER`).
- **Sidebar đã tối ưu**:
  - **Tổng quan**: Dashboard (`/dashboard`), Báo cáo vận hành (`/reports`), Bảng điểm thực nghiệm (`/benchmarks`)
  - **Kênh bán & AI**: Pancake AI (Chat + LLM + M3) (`/workbench`), Bài đăng & Comment AI (`/sale-posts`), Dữ liệu HITL AI (`/hitl-feedback`)
  - **Đơn hàng & CRM**: Đơn hàng nháp (`/orders`), Khách hàng CRM (`/customers`) — đều đọc/ghi DB thật.
  - **Bài đăng & Webhook kênh bán**: Trang khách hàng công khai (`/shop` — xem bài mở bán, gửi bình luận đặt hàng/hỏi shop và nhận phản hồi đã duyệt), Bài đăng & Comment AI cho nhân viên (`/sale-posts` — bố cục 3 cột Danh sách bài đăng / Chi tiết bình luận / AI phân tích & xử lý M3, nút Tạo đơn nháp, Trả lời bình luận và Chuyển Inbox trực tiếp sang `/workbench`), Kết nối Kênh & Webhook (`/channels` — cấu hình Fanpage, che Access Token bảo mật, bật/tắt webhook & đồng bộ Graph API).
  - **Catalog**: Catalog áo Voie (`/catalog`), Biến thể, Giá & Tồn kho (`/catalog-variants`)
  - **Quản trị & Tài khoản**: Người dùng (`/users`), RBAC (`/rbac`), Kênh & Webhook (`/channels`), Nhật ký (`/audit-logs`), Tài khoản (`/account/*`)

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
