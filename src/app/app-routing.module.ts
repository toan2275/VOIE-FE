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
import { CustomersComponent } from './pages/customers/customers.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { HitlFeedbackComponent } from './pages/hitl-feedback/hitl-feedback.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';
import { OrdersComponent } from './pages/orders/orders.component';
import { RbacComponent } from './pages/rbac/rbac.component';
import { ReportsComponent } from './pages/reports/reports.component';
import { SalePostsComponent } from './pages/sale-posts/sale-posts.component';
import { ShopComponent } from './pages/shop/shop.component';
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
    path: 'shop',
    component: ShopComponent,
    data: {
      title: 'Cửa hàng VOIE Store',
      subtitle: 'Xem bài viết mở bán và đặt hàng trực tiếp'
    }
  },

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
      subtitle: 'So sánh M1/M2/M3 theo tập chuẩn, nhãn thực thể & đánh giá trực tiếp engine M3'
    }
  },
  {
    path: 'workbench',
    component: WorkbenchComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Chốt đơn Pancake',
      subtitle: 'Quản lý hội thoại khách hàng và lên đơn trực tiếp',
      permissions: ['PERM_ORDER_EXTRACT']
    }
  },
  {
    path: 'inbox',
    redirectTo: 'workbench',
    pathMatch: 'full'
  },
  {
    path: 'sale-posts',
    component: SalePostsComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Bài đăng & Bình luận',
      subtitle: 'Quản lý bài viết bán hàng, phản hồi bình luận và lên đơn',
      permissions: ['PERM_POST_READ']
    }
  },
  {
    path: 'llm-assistant',
    redirectTo: 'workbench',
    pathMatch: 'full'
  },
  {
    path: 'hitl-feedback',
    component: HitlFeedbackComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Dữ liệu HITL AI',
      subtitle: 'Thu thập phản hồi chỉnh sửa của nhân viên & xuất dataset tái huấn luyện',
      permissions: ['PERM_ORDER_REVIEW']
    }
  },
  {
    path: 'orders',
    component: OrdersComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Quản lý Đơn hàng',
      subtitle: 'Theo dõi đơn hàng từ hội thoại và duyệt chốt đơn',
      permissions: ['PERM_ORDER_READ']
    }
  },
  {
    path: 'customers',
    component: CustomersComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Khách hàng (CRM)',
      subtitle: 'Danh bạ khách hàng theo số điện thoại và lịch sử mua hàng',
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
      title: 'Phân loại, tồn kho',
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
      title: 'Phân quyền hệ thống',
      subtitle: 'Khung module vai trò & ma trận phân quyền',
      permissions: ['PERM_ADMIN_MANAGE']
    }
  },
  {
    path: 'channels',
    component: ChannelsComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Kết nối Facebook & Kênh',
      subtitle: 'Cấu hình Facebook Fanpage, bảo mật token và Webhook thời gian thực',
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
      subtitle: 'Thông tin cá nhân, vai trò và quyền truy cập RBAC'
    }
  },
  {
    path: 'account/change-password',
    component: ChangePasswordComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Đổi mật khẩu',
      subtitle: 'Cập nhật mật khẩu bảo mật cho tài khoản'
    }
  },
  {
    path: 'account/settings',
    component: SettingsComponent,
    canActivate: [AuthGuard],
    data: {
      title: 'Cài đặt AI & Hệ thống',
      subtitle: 'Cấu hình AI mặc định và kiểm tra kết nối Gemini/OpenAI'
    }
  },

  { path: '**', component: NotFoundComponent }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
