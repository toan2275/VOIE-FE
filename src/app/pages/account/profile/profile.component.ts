import { Component } from '@angular/core';
import { AuthService } from '../../../service/AuthService/auth-service.service';
import { ApiErrorService } from '../../../service/SystemService/api-error.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html'
})
export class ProfileComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'GET', path: '/api/v1/auth/my-permissions', purpose: 'Lấy danh sách quyền RBAC hiệu lực', permission: 'Authenticated' },
    { method: 'POST', path: '/api/v1/auth/check-permission', purpose: 'Kiểm tra quyền theo (resource, action)', permission: 'Authenticated' },
    { method: 'GET', path: '/api/v1/users/me', purpose: 'Lấy hồ sơ UserProfile chi tiết từ DB', permission: 'Authenticated' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Hồ sơ tài khoản & JWT', description: 'Xem và cập nhật họ tên, email, SĐT từ bảng user_profiles.', phase: 'Skeleton' },
    { title: 'Tra cứu quyền hiệu lực RBAC', description: 'Hiển thị các mã quyền PERM_* được gán cho tài khoản hiện tại.', phase: 'Skeleton' }
  ];

  constructor(
    private authService: AuthService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.authService.getMyPermissions().subscribe({
      next: (res) => {
        this.pingLoading = false;
        const perms = res.data?.permissions ?? [];
        this.pingResult = `GET /api/v1/auth/my-permissions OK — tài khoản hiện có ${perms.length} quyền.`;
      },
      error: (err) => {
        this.pingLoading = false;
        this.pingResult = this.apiError.normalize(err, 'Không tải được quyền RBAC').message;
      }
    });
  }
}
