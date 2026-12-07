import { Component } from '@angular/core';
import { ExtractionService } from '../../service/ExtractionService/extraction.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-compare',
  templateUrl: './compare.component.html'
})
export class CompareComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'POST', path: '/api/v1/compare', purpose: 'Đối chiếu song song M1 (Regex), M2 (Perceptron), M3 (Hybrid)', permission: 'PERM_ORDER_EXTRACT' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'So sánh 3 mô hình song song', description: 'Đo latency và đối chiếu kết quả trích xuất giữa M1, M2, M3 trên cùng 1 hội thoại.', phase: 'Skeleton' },
    { title: 'Phát hiện khác biệt trường dữ liệu', description: 'Đánh dấu trường nào được chuẩn hóa khác nhau giữa các mô hình.', phase: 'Skeleton' }
  ];

  constructor(
    private extractionService: ExtractionService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.extractionService.compareModels({ text: 'Lấy áo polo đen L', use_llm: false }).subscribe({
      next: (res) => {
        this.pingLoading = false;
        this.pingResult = `POST /api/v1/compare (skeleton) OK — success=${res.success}.`;
      },
      error: (err) => {
        this.pingLoading = false;
        this.pingResult = this.apiError.normalize(err, 'Không kết nối được /api/v1/compare').message;
      }
    });
  }
}
