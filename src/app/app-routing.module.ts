import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './authenticate/login/login.component';
import { RegisterComponent } from './authenticate/register/register.component';
import { ChangePasswordComponent } from './pages/account/change-password/change-password.component';
import { ProfileComponent } from './pages/account/profile/profile.component';
import { SettingsComponent } from './pages/account/settings/settings.component';
import { AuditLogsComponent } from './pages/audit-logs/audit-logs.component';
import { BenchmarksComponent } from './pages/benchmarks/benchmarks.component';
import { CatalogVariantsComponent } from './pages/catalog-variants/catalog-variants.component';
import { CatalogComponent } from './pages/catalog/catalog.component';
import { ChannelsComponent } from './pages/channels/channels.component';
import { CompareComponent } from './pages/compare/compare.component';
import { CustomersComponent } from './pages/customers/customers.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { HitlFeedbackComponent } from './pages/hitl-feedback/hitl-feedback.component';
import { InboxComponent } from './pages/inbox/inbox.component';
import { LlmAssistantComponent } from './pages/llm-assistant/llm-assistant.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';
import { OrdersComponent } from './pages/orders/orders.component';
import { RbacComponent } from './pages/rbac/rbac.component';
import { ReportsComponent } from './pages/reports/reports.component';
import { SalePostsComponent } from './pages/sale-posts/sale-posts.component';
import { UsersComponent } from './pages/users/users.component';
import { WorkbenchComponent } from './pages/workbench/workbench.component';
import { AuthGuard } from './security/guards/auth.guard';
import { GuestGuard } from './security/guards/guest.guard';

const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'home', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent, canActivate: [GuestGuard] },
  { path: 'register', component: RegisterComponent, canActivate: [GuestGuard] },

  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Dashboard',
      subtitle: 'Tổng quan bộ khung các module hệ thống'
    }
  },
  {
    path: 'reports',
    component: ReportsComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Báo cáo & Thống kê',
      subtitle: 'Khung module tổng hợp số liệu vận hành',
      permissions: ['PERM_ORDER_READ']
    }
  },
  {
    path: 'benchmarks',
    component: BenchmarksComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Bảng điểm thực nghiệm',
      subtitle: 'Khung module đánh giá hiệu năng mô hình NLP'
    }
  },
  {
    path: 'workbench',
    component: WorkbenchComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Chốt đơn Pancake',
      subtitle: 'Khung module trích xuất hội thoại đa lượt & HITL',
      permissions: ['PERM_ORDER_EXTRACT']
    }
  },
  {
    path: 'inbox',
    component: InboxComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Hộp thư hội thoại đa kênh',
      subtitle: 'Khung module quản lý phiên chat lưu DB',
      permissions: ['PERM_ORDER_READ']
    }
  },
  {
    path: 'sale-posts',
    component: SalePostsComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Bài đăng & Bình luận AI',
      subtitle: 'Khung module bài đăng bán áo và phản hồi bình luận AI',
      permissions: ['PERM_POST_READ']
    }
  },
  {
    path: 'compare',
    component: CompareComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'So sánh M1 / M2 / M3',
      subtitle: 'Khung module đối chiếu kết quả giữa các mô hình',
      permissions: ['PERM_ORDER_EXTRACT']
    }
  },
  {
    path: 'llm-assistant',
    component: LlmAssistantComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Trợ lý LLM & CSKH',
      subtitle: 'Khung module chuẩn hóa slang & sinh câu hỏi CSKH',
      permissions: ['PERM_ORDER_EXTRACT']
    }
  },
  {
    path: 'hitl-feedback',
    component: HitlFeedbackComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Dữ liệu HITL AI',
      subtitle: 'Khung module thu thập phản hồi sửa sai & dataset',
      permissions: ['PERM_ORDER_REVIEW']
    }
  },
  {
    path: 'orders',
    component: OrdersComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Đơn hàng nháp',
      subtitle: 'Khung module quản lý đơn hàng trích xuất & HITL',
      permissions: ['PERM_ORDER_READ']
    }
  },
  {
    path: 'customers',
    component: CustomersComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Khách hàng (CRM)',
      subtitle: 'Khung module danh bạ khách hàng theo SĐT',
      permissions: ['PERM_ORDER_READ']
    }
  },
  {
    path: 'catalog',
    component: CatalogComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Catalog áo Voie',
      subtitle: 'Quản lý nhóm áo, mã SKU, từ đồng nghĩa, màu sắc & kích cỡ',
      permissions: ['PERM_CATALOG_READ']
    }
  },
  {
    path: 'catalog-variants',
    component: CatalogVariantsComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Phân loại, Giá & Tồn kho',
      subtitle: 'Quản lý phân loại SKU × Màu chuẩn × Size chuẩn, giá bán & tồn kho',
      permissions: ['PERM_CATALOG_READ']
    }
  },
  {
    path: 'users',
    component: UsersComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Quản lý người dùng',
      subtitle: 'Khung module quản trị tài khoản nhân viên',
      permissions: ['PERM_USER_READ']
    }
  },
  {
    path: 'rbac',
    component: RbacComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Phân quyền RBAC',
      subtitle: 'Khung module vai trò & ma trận phân quyền',
      permissions: ['PERM_ADMIN_MANAGE']
    }
  },
  {
    path: 'channels',
    component: ChannelsComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Kết nối Kênh & Webhook',
      subtitle: 'Khung module cấu hình Facebook Fanpage & Webhook',
      permissions: ['PERM_ADMIN_MANAGE']
    }
  },
  {
    path: 'audit-logs',
    component: AuditLogsComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Nhật ký thao tác',
      subtitle: 'Khung module lưu vết kiểm toán hệ thống',
      permissions: ['PERM_ADMIN_MANAGE']
    }
  },
  {
    path: 'account/profile',
    component: ProfileComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Hồ sơ & Quyền',
      subtitle: 'Khung module thông tin tài khoản & RBAC'
    }
  },
  {
    path: 'account/change-password',
    component: ChangePasswordComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Đổi mật khẩu',
      subtitle: 'Khung module cập nhật mật khẩu'
    }
  },
  {
    path: 'account/settings',
    component: SettingsComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Cài đặt LLM & API',
      subtitle: 'Khung module cấu hình hệ thống'
    }
  },

  { path: '**', component: NotFoundComponent }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
