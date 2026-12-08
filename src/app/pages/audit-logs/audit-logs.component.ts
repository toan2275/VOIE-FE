import { Component } from '@angular/core';
import { AuditLogService } from '../../service/AuditService/audit-log.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-audit-logs',
  templateUrl: './audit-logs.component.html'
})
export class AuditLogsComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'GET', path: '/api/v1/audit-logs', purpose: 'Tra cứu nhật ký thao tác hệ thống theo module & người thực hiện', permission: 'PERM_ADMIN_MANAGE' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Truy vết thay đổi (Before / After JSON)', description: 'Ghi nhận ai duyệt đơn, sửa SKU, khóa tài khoản hoặc chỉnh sửa câu trả lời AI.', phase: 'Skeleton' },
    { title: 'Bộ lọc Kiểm toán theo Module', description: 'Lọc lịch sử theo module (ORDERS, CATALOG, RBAC, POSTS) và khoảng thời gian.', phase: 'Skeleton' }
  ];

  constructor(
    private auditService: AuditLogService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.auditService.getAuditLogs('', 0, 10).subscribe({
      next: (res) => {
        this.pingLoading = false;
        const count = res.data?.total_elements ?? 0;
        this.pingResult = `Kết nối GET /api/v1/audit-logs (skeleton) thành công — ${count} bản ghi.`;
      },
      error: (err) => {
        this.pingLoading = false;
        this.pingResult = this.apiError.normalize(err, 'Không truy cập được /api/v1/audit-logs').message;
      }
    });
  }
}
