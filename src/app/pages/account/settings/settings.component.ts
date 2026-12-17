import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, forkJoin, takeUntil } from 'rxjs';
import { HealthResponse, LlmStatusResponse } from '../../../dto/response/Health/HealthResponse';
import { UiErrorState, emptyUiError, toUiError } from '../../../helper/catalog-utils';
import { HealthService } from '../../../service/HealthService/health.service';
import { LlmService } from '../../../service/LlmService/llm.service';
import { ApiErrorService } from '../../../service/SystemService/api-error.service';
import { ToastrService } from '../../../service/SystemService/toastr.service';
import { VoiePreferences, VoiePreferencesService } from '../../../service/SystemService/voie-preferences.service';

@Component({
  selector: 'app-settings',
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css']
})
export class SettingsComponent implements OnInit, OnDestroy {
  readonly providerOptions: Array<{ value: VoiePreferences['llmProvider']; label: string }> = [
    { value: 'auto', label: 'Tự động (theo cấu hình Backend)' },
    { value: 'gemini', label: 'Google Gemini' },
    { value: 'openai', label: 'OpenAI' }
  ];

  prefs: VoiePreferences;
  pageError: UiErrorState = emptyUiError();
  healthData: HealthResponse | null = null;
  llmStatus: LlmStatusResponse | null = null;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private preferencesService: VoiePreferencesService,
    private healthService: HealthService,
    private llmService: LlmService,
    private apiError: ApiErrorService,
    private toastr: ToastrService
  ) {
    this.prefs = this.preferencesService.getPreferences();
  }

  ngOnInit(): void {
    this.loadSystemStatus();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadSystemStatus(): void {
    this.pageError = emptyUiError();

    forkJoin({
      health: this.healthService.getHealth(),
      llm: this.llmService.getStatus()
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ health, llm }) => {
          this.healthData = health.data ?? null;
          this.llmStatus = llm.data ?? null;
        },
        error: (err) => {
          this.pageError = toUiError(
            this.apiError.normalize(err, 'Không thể tải trạng thái Backend và cấu hình AI.')
          );
        }
      });
  }

  savePreferences(): void {
    this.prefs = {
      defaultMethod: 'M3_hybrid_ner_norm',
      defaultUseLlm: Boolean(this.prefs.defaultUseLlm),
      llmProvider: this.prefs.llmProvider || 'auto',
      llmModel: (this.prefs.llmModel || '').trim(),
      llmApiKey: ''
    };
    this.preferencesService.savePreferences(this.prefs);
    this.toastr.success('Đã lưu cài đặt AI', 'Tùy chọn mới sẽ tự động áp dụng cho Chốt đơn Pancake.');
  }

  resetPreferences(): void {
    this.prefs = this.preferencesService.resetPreferences();
    this.toastr.info('Đã khôi phục mặc định', 'Hệ thống quay về cấu hình mặc định ban đầu.');
  }
}
