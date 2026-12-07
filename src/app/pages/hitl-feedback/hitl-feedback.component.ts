import { Component } from '@angular/core';
import { HitlFeedbackService } from '../../service/HitlService/hitl-feedback.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-hitl-feedback',
  templateUrl: './hitl-feedback.component.html'
})
export class HitlFeedbackComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'GET', path: '/api/v1/hitl-feedback', purpose: 'Danh sách mẫu nhân viên sửa sai từ Workbench/Orders', permission: 'PERM_ORDER_REVIEW' },
    { method: 'POST', path: '/api/v1/hitl-feedback', purpose: 'Ghi nhận cặp nhãn (predicted_json -> corrected_json) vào kho dữ liệu', permission: 'PERM_ORDER_REVIEW' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Thu thập Phản hồi Sửa sai (Active Learning)', description: 'Lưu tự động các trường CSKH phải chỉnh sửa lại khi duyệt đơn để phát hiện điểm yếu của M2/M3.', phase: 'Skeleton' },
    { title: 'Xuất Dataset JSONL để Huấn luyện lại', description: 'Đánh dấu và export các mẫu chuẩn hóa phục vụ tái huấn luyện Averaged Perceptron / NER.', phase: 'Skeleton' }
  ];

  constructor(
    private hitlService: HitlFeedbackService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.hitlService.getFeedbacks(undefined, 0, 10).subscribe({
      next: (res) => {
        this.pingLoading = false;
        const count = res.data?.total_elements ?? 0;
        this.pingResult = `Kết nối GET /api/v1/hitl-feedback (skeleton) thành công — ${count} mẫu feedback.`;
      },
      error: (err) => {
        this.pingLoading = false;
        this.pingResult = this.apiError.normalize(err, 'Không truy cập được /api/v1/hitl-feedback').message;
      }
    });
  }
}
