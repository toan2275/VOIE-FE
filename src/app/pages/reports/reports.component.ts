import { Component } from '@angular/core';
import { ReportService } from '../../service/ReportService/report.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-reports',
  templateUrl: './reports.component.html'
})
export class ReportsComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'GET', path: '/api/v1/reports/summary', purpose: 'Tổng hợp số đơn nháp, tỷ lệ duyệt, comment AI & khách hàng từ DB', permission: 'PERM_ORDER_READ' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Thống kê Vận hành Server-side', description: 'Thay thế việc đếm tạm ở client bằng query tổng hợp theo ngày, kênh và nhân viên trực.', phase: 'Skeleton' },
    { title: 'Phân tích Chất lượng Trích xuất', description: 'Theo dõi tỷ lệ MISSING / AMBIGUOUS theo từng trường (ITEM, COLOR, SIZE, PHONE, ADDR) & xuất CSV.', phase: 'Skeleton' }
  ];

  constructor(
    private reportService: ReportService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.reportService.getSummary().subscribe({
      next: (res) => {
        this.pingLoading = false;
        const d = res.data;
        this.pingResult = `GET /api/v1/reports/summary OK — Đơn nháp: ${d?.total_draft_orders ?? 0}, Bài đăng: ${d?.total_sale_posts ?? 0}, Comment: ${d?.total_comments_processed ?? 0}.`;
      },
      error: (err) => {
        this.pingLoading = false;
        this.pingResult = this.apiError.normalize(err, 'Không truy cập được /api/v1/reports/summary').message;
      }
    });
  }
}
