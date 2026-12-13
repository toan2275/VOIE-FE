import { Component } from '@angular/core';
import { ReferenceDataService } from '../../service/ReferenceDataService/reference-data.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-benchmarks',
  templateUrl: './benchmarks.component.html'
})
export class BenchmarksComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'GET', path: '/api/v1/benchmarks', purpose: 'Lấy kết quả thực nghiệm M3 Hybrid NER trên val & test', permission: 'Public' },
    { method: 'GET', path: '/api/v1/conversations', purpose: 'Lấy danh sách hội thoại mẫu đánh giá', permission: 'Public' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Bảng điểm M3 Hybrid NER', description: 'Theo dõi Span Micro-F1, Field EM, False Fill Rate của mô hình M3 trên các tập chuẩn.', phase: 'Skeleton' },
    { title: 'Đánh giá Batch CSV / JSONL', description: 'Tải lên tập dữ liệu kiểm thử để chấm điểm tự động mô hình M3.', phase: 'Skeleton' }
  ];

  constructor(
    private referenceDataService: ReferenceDataService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.referenceDataService.getBenchmarks().subscribe({
      next: (res) => {
        this.pingLoading = false;
        this.pingResult = `GET /api/v1/benchmarks (skeleton) OK — success=${res.success}.`;
      },
      error: (err) => {
        this.pingLoading = false;
        this.pingResult = this.apiError.normalize(err, 'Không truy cập được /api/v1/benchmarks').message;
      }
    });
  }
}
