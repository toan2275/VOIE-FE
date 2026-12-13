import { Component } from '@angular/core';
import { LlmService } from '../../service/LlmService/llm.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-llm-assistant',
  templateUrl: './llm-assistant.component.html'
})
export class LlmAssistantComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'GET', path: '/api/v1/llm/status', purpose: 'Kiểm tra trạng thái Gemini/OpenAI & fallback nội bộ', permission: 'Public' },
    { method: 'POST', path: '/api/v1/llm/normalize', purpose: 'Tiền chuẩn hóa teencode/slang Anh-Việt', permission: 'PERM_ORDER_EXTRACT' },
    { method: 'POST', path: '/api/v1/llm/suggest-question', purpose: 'Gợi ý câu hỏi CSKH cho trường thiếu/mơ hồ', permission: 'PERM_ORDER_EXTRACT' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Tiền chuẩn hóa Tiếng bồi & Slang', description: 'Chuyển từ ngữ pha tiếng Anh/teencode về tiếng Việt chuẩn trước khi tách thực thể.', phase: 'Skeleton' },
    { title: 'Sinh câu hỏi CSKH tự động', description: 'Sinh câu hỏi lịch sự gửi khách hàng khi đơn thiếu size, màu, SĐT hoặc địa chỉ.', phase: 'Skeleton' }
  ];

  constructor(
    private llmService: LlmService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.llmService.getStatus().subscribe({
      next: (res) => {
        this.pingLoading = false;
        this.pingResult = `GET /api/v1/llm/status OK — offlineFallbackAvailable=${Boolean(res.data?.offline_fallback_available)}.`;
      },
      error: (err) => {
        this.pingLoading = false;
        this.pingResult = this.apiError.normalize(err, 'Không kết nối được /api/v1/llm/status').message;
      }
    });
  }
}
