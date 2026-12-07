import { Component } from '@angular/core';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { UserManagementService } from '../../service/UserService/user-management.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-users',
  templateUrl: './users.component.html'
})
export class UsersComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'GET', path: '/api/v1/users/me', purpose: 'Lấy hồ sơ chi tiết của người dùng hiện tại', permission: 'Authenticated' },
    { method: 'PUT', path: '/api/v1/users/me', purpose: 'Cập nhật họ tên, email, SĐT, địa chỉ cá nhân', permission: 'Authenticated' },
    { method: 'GET', path: '/api/v1/users', purpose: 'Danh sách tài khoản nhân viên phân trang', permission: 'PERM_USER_READ' },
    { method: 'PATCH', path: '/api/v1/users/{userId}/status', purpose: 'Khóa hoặc mở khóa tài khoản (ACTIVE / LOCKED)', permission: 'PERM_ADMIN_MANAGE' },
    { method: 'PUT', path: '/api/v1/users/{userId}/roles', purpose: 'Gán danh sách vai trò (ADMIN, USER, ...) cho tài khoản', permission: 'PERM_ADMIN_MANAGE' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Danh sách tài khoản nhân viên', description: 'Quản lý trạng thái hoạt động, thông tin UserProfile và bộ lọc theo vai trò.', phase: 'Skeleton' },
    { title: 'Gán vai trò & Thu hồi cache quyền', description: 'Cập nhật account_roles đồng thời làm mới Redis permission cache tức thì.', phase: 'Skeleton' }
  ];

  constructor(
    private userService: UserManagementService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.userService.getUsers(0, 10).subscribe({
      next: (res) => {
        this.pingLoading = false;
        const count = res.data?.total_elements ?? 0;
        this.pingResult = `Kết nối GET /api/v1/users (skeleton) thành công — ${count} bản ghi.`;
      },
      error: (err) => {
        this.pingLoading = false;
        this.pingResult = this.apiError.normalize(err, 'Không truy cập được /api/v1/users').message;
      }
    });
  }
}
