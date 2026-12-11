export interface SidebarNavItem {
  label: string;
  route: string;
  iconClass: string;
  requiredPermissions?: string[];
}

export interface SidebarNavSection {
  title: string;
  items: SidebarNavItem[];
}

export const SIDEBAR_NAV_SECTIONS: SidebarNavSection[] = [
  {
    title: 'Tổng quan & Báo cáo',
    items: [
      { label: 'Dashboard', route: '/dashboard', iconClass: 'fa-solid fa-chart-pie' },
      {
        label: 'Báo cáo vận hành',
        route: '/reports',
        iconClass: 'fa-solid fa-chart-line',
        requiredPermissions: ['PERM_ORDER_READ']
      },
      { label: 'Bảng điểm thực nghiệm', route: '/benchmarks', iconClass: 'fa-solid fa-chart-bar' }
    ]
  },
  {
    title: 'Kênh bán & AI',
    items: [
      {
        label: 'Chốt đơn Pancake',
        route: '/workbench',
        iconClass: 'fa-solid fa-comments-dollar',
        requiredPermissions: ['PERM_ORDER_EXTRACT']
      },
      {
        label: 'Hộp thư hội thoại',
        route: '/inbox',
        iconClass: 'fa-solid fa-inbox',
        requiredPermissions: ['PERM_ORDER_READ']
      },
      {
        label: 'Bài đăng & Comment AI',
        route: '/sale-posts',
        iconClass: 'fa-solid fa-bullhorn',
        requiredPermissions: ['PERM_POST_READ']
      },
      {
        label: 'So sánh M1 / M2 / M3',
        route: '/compare',
        iconClass: 'fa-solid fa-code-compare',
        requiredPermissions: ['PERM_ORDER_EXTRACT']
      },
      {
        label: 'Trợ lý LLM & CSKH',
        route: '/llm-assistant',
        iconClass: 'fa-solid fa-wand-magic-sparkles',
        requiredPermissions: ['PERM_ORDER_EXTRACT']
      },
      {
        label: 'Dữ liệu HITL AI',
        route: '/hitl-feedback',
        iconClass: 'fa-solid fa-database',
        requiredPermissions: ['PERM_ORDER_REVIEW']
      }
    ]
  },
  {
    title: 'Đơn hàng & Khách hàng',
    items: [
      {
        label: 'Đơn hàng nháp',
        route: '/orders',
        iconClass: 'fa-solid fa-file-invoice',
        requiredPermissions: ['PERM_ORDER_READ']
      },
      {
        label: 'Khách hàng (CRM)',
        route: '/customers',
        iconClass: 'fa-solid fa-address-book',
        requiredPermissions: ['PERM_ORDER_READ']
      }
    ]
  },
  {
    title: 'Catalog & Kho',
    items: [
      {
        label: 'Catalog áo Voie',
        route: '/catalog',
        iconClass: 'fa-solid fa-shirt',
        requiredPermissions: ['PERM_CATALOG_READ']
      },
      {
        label: 'Phân loại, Giá & Tồn kho',
        route: '/catalog-variants',
        iconClass: 'fa-solid fa-boxes-stacked',
        requiredPermissions: ['PERM_CATALOG_READ']
      }
    ]
  },
  {
    title: 'Quản trị hệ thống',
    items: [
      {
        label: 'Quản lý người dùng',
        route: '/users',
        iconClass: 'fa-solid fa-users-gear',
        requiredPermissions: ['PERM_USER_READ']
      },
      {
        label: 'Phân quyền RBAC',
        route: '/rbac',
        iconClass: 'fa-solid fa-user-shield',
        requiredPermissions: ['PERM_ADMIN_MANAGE']
      },
      {
        label: 'Kết nối Kênh & Webhook',
        route: '/channels',
        iconClass: 'fa-solid fa-plug',
        requiredPermissions: ['PERM_ADMIN_MANAGE']
      },
      {
        label: 'Nhật ký thao tác',
        route: '/audit-logs',
        iconClass: 'fa-solid fa-clipboard-list',
        requiredPermissions: ['PERM_ADMIN_MANAGE']
      }
    ]
  },
  {
    title: 'Tài khoản',
    items: [
      { label: 'Hồ sơ & Quyền', route: '/account/profile', iconClass: 'fa-regular fa-id-card' },
      { label: 'Đổi mật khẩu', route: '/account/change-password', iconClass: 'fa-solid fa-key' },
      { label: 'Cài đặt LLM & API', route: '/account/settings', iconClass: 'fa-solid fa-sliders' }
    ]
  }
];
