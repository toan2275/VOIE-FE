import { Component } from '@angular/core';
import { ExtractionService } from '../../service/ExtractionService/extraction.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-workbench',
  templateUrl: './workbench.component.html'
})
export class WorkbenchComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'POST', path: '/api/v1/extract', purpose: 'Trích xuất thông tin đơn hàng từ 1 tin nhắn', permission: 'PERM_ORDER_EXTRACT' },
    { method: 'POST', path: '/api/v1/extract-turns', purpose: 'Gộp hội thoại đa lượt kiểu Pancake (đổi ý, thêm dòng)', permission: 'PERM_ORDER_EXTRACT' },
    { method: 'GET', path: '/api/v1/samples', purpose: 'Lấy bộ mẫu hội thoại & quick samples', permission: 'Public' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Khung hội thoại đa lượt Pancake', description: 'Tích chọn lượt tin nhắn khách hàng và chạy pipeline gộp trạng thái.', phase: 'Skeleton' },
    { title: 'Tô sáng bằng chứng & Form chốt đơn HITL', description: 'Hiển thị offset thực thể và cho phép nhân viên xác nhận trước khi lưu.', phase: 'Skeleton' }
  ];

  constructor(
    private extractionService: ExtractionService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.extractionService
      .extractSingle({ text: 'Cho 1 áo thun trắng size M', method: 'M3_hybrid_ner_norm', use_llm: false })
      .subscribe({
        next: (res) => {
          this.pingLoading = false;
          this.pingResult = `POST /api/v1/extract (skeleton) OK — status: ${res.data?.order_status || 'SKELETON'}.`;
        },
        error: (err) => {
          this.pingLoading = false;
          this.pingResult = this.apiError.normalize(err, 'Không kết nối được /api/v1/extract').message;
        }
      });
  }
}
