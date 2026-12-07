import { Component } from '@angular/core';
import { RbacService } from '../../service/RbacService/rbac.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-rbac',
  templateUrl: './rbac.component.html'
})
export class RbacComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'GET', path: '/api/v1/rbac/roles', purpose: 'Lấy danh sách Role kèm danh sách mã quyền', permission: 'PERM_ADMIN_MANAGE' },
    { method: 'GET', path: '/api/v1/rbac/permissions', purpose: 'Danh mục tất cả Permission trong hệ thống', permission: 'PERM_ADMIN_MANAGE' },
    { method: 'POST', path: '/api/v1/rbac/roles', purpose: 'Tạo hoặc cập nhật ma trận quyền cho Role', permission: 'PERM_ADMIN_MANAGE' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Quản lý Vai trò (Roles)', description: 'Định nghĩa các vai trò nghiệp vụ: ADMIN, USER (CSKH), Trưởng ca duyệt đơn.', phase: 'Skeleton' },
    { title: 'Ma trận Phân quyền (Role-Permission)', description: 'Bật/tắt quyền theo resource (ORDER, CATALOG, POST, COMMENT, USER, ADMIN) trên giao diện.', phase: 'Skeleton' }
  ];

  constructor(
    private rbacService: RbacService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.rbacService.getRoles().subscribe({
      next: (res) => {
        this.pingLoading = false;
        this.pingResult = `Kết nối GET /api/v1/rbac/roles (skeleton) thành công — ${(res.data || []).length} roles.`;
      },
      error: (err) => {
        this.pingLoading = false;
        this.pingResult = this.apiError.normalize(err, 'Không truy cập được /api/v1/rbac/roles').message;
      }
    });
  }
}
