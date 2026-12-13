import { Component } from '@angular/core';
import { HealthService } from '../../../service/HealthService/health.service';
import { ApiErrorService } from '../../../service/SystemService/api-error.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-settings',
  templateUrl: './settings.component.html'
})
export class SettingsComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'GET', path: '/api/v1/health', purpose: 'Kiểm tra kết nối tới backend VOIE-BE', permission: 'Public' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Cấu hình Engine M3 & LLM mặc định', description: 'Dùng engine M3_hybrid_ner_norm mặc định, tùy chọn provider Gemini/OpenAI và API key cục bộ.', phase: 'Skeleton' },
    { title: 'Kiểm tra kết nối Backend', description: 'Xác minh endpoint BaseURL.API_URL và trạng thái hệ thống.', phase: 'Skeleton' }
  ];

  constructor(
    private healthService: HealthService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.healthService.getHealth().subscribe({
      next: (res) => {
        this.pingLoading = false;
        this.pingResult = `GET /api/v1/health OK — service=${res.data?.service}, status=${res.data?.status}.`;
      },
      error: (err) => {
        this.pingLoading = false;
        this.pingResult = this.apiError.normalize(err, 'Không kết nối được /api/v1/health').message;
      }
    });
  }
}
