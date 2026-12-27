import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject, forkJoin, takeUntil } from 'rxjs';
import { CreateHitlFeedbackRequest } from '../../dto/request/Hitl/HitlFeedbackRequest';
import {
  HitlFeedbackResponse,
  HitlFeedbackSummaryResponse
} from '../../dto/response/Hitl/HitlFeedbackResponse';
import {
  CATALOG_PAGE_SIZE_OPTIONS,
  DEFAULT_CATALOG_PAGE_SIZE,
  UiErrorState,
  emptyUiError,
  toUiError
} from '../../helper/catalog-utils';
import {
  EVIDENCE_LEGEND_ITEMS,
  getEntityLabelMeta
} from '../../helper/evidence-highlight-utils';
import { HitlFeedbackService } from '../../service/HitlService/hitl-feedback.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';

export type HitlExportFilter = 'ALL' | 'PENDING' | 'EXPORTED';

export interface FieldBreakdownRow {
  token: string;
  label: string;
  count: number;
  percent: number;
}

const EXTRA_FIELD_LABELS: Record<string, string> = {
  ITEMS: 'Danh sách sản phẩm / Biến thể',
  CUSTOMER_NAME: 'Tên khách hàng',
  CUSTOMER_PHONE: 'Số điện thoại',
  SHIPPING_ADDRESS: 'Địa chỉ giao hàng',
  NOTES: 'Ghi chú đơn hàng',
  MANUAL_CORRECTION: 'Chỉnh sửa thủ công',
  PRODUCT: 'Sản phẩm'
};

@Component({
  selector: 'app-hitl-feedback',
  templateUrl: './hitl-feedback.component.html',
  styleUrls: ['./hitl-feedback.component.css']
})
export class HitlFeedbackComponent implements OnInit, OnDestroy {
  readonly statusOptions: Array<{ value: HitlExportFilter; label: string }> = [
    { value: 'ALL', label: 'Tất cả mẫu' },
    { value: 'PENDING', label: 'Chờ xuất dataset' },
    { value: 'EXPORTED', label: 'Đã xuất dataset' }
  ];

  readonly engineOptions: string[] = [
    'M3_hybrid_ner_norm',
    'M2_ner_perceptron',
    'M1_baseline_regex',
    'LLM_FALLBACK'
  ];

  readonly entityFieldChoices = EVIDENCE_LEGEND_ITEMS.map((item) => ({
    token: item.label,
    label: `${item.shortVi} (${item.label})`
  }));

  readonly pageSizeOptions = CATALOG_PAGE_SIZE_OPTIONS;

  loading = false;
  exporting = false;
  saving = false;
  deleting = false;

  pageError: UiErrorState = emptyUiError();
  saveError: UiErrorState = emptyUiError();

  feedbacks: HitlFeedbackResponse[] = [];
  summary: HitlFeedbackSummaryResponse | null = null;
  totalElements = 0;

  statusFilter: HitlExportFilter = 'ALL';
  keyword = '';
  includeAlreadyExported = false;
  page = 0;
  size = DEFAULT_CATALOG_PAGE_SIZE;

  selectedFeedback: HitlFeedbackResponse | null = null;
  pendingDelete: HitlFeedbackResponse | null = null;
  createModalOpen = false;
  createForm: FormGroup;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private hitlService: HitlFeedbackService,
    private apiError: ApiErrorService,
    private toastr: ToastrService
  ) {
    this.createForm = this.fb.group({
      raw_text: ['', [Validators.required, Validators.maxLength(4000)]],
      engine_used: ['M3_hybrid_ner_norm', [Validators.maxLength(50)]],
      draft_order_id: ['', [Validators.maxLength(36)]],
      corrected_fields: ['', [Validators.maxLength(500)]],
      predicted_json: ['', [Validators.maxLength(4000)]],
      corrected_json: ['', [Validators.maxLength(4000)]]
    });
  }

  ngOnInit(): void {
    this.loadData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get breakdownRows(): FieldBreakdownRow[] {
    const map = this.summary?.field_error_breakdown;
    if (!map) {
      return [];
    }
    const entries = Object.entries(map);
    if (entries.length === 0) {
      return [];
    }
    const maxCount = Math.max(...entries.map(([, count]) => count), 1);
    return entries.map(([token, count]) => ({
      token,
      label: this.resolveFieldDisplay(token),
      count,
      percent: Math.round((count / maxCount) * 100)
    }));
  }

  get topEngineSummary(): string {
    const breakdown = this.summary?.engine_breakdown;
    if (!breakdown) {
      return 'M3_hybrid_ner_norm';
    }
    const sorted = Object.entries(breakdown).sort((a, b) => b[1] - a[1]);
    if (sorted.length === 0) {
      return 'Chưa có dữ liệu';
    }
    return `${sorted[0][0]} (${sorted[0][1]})`;
  }

  get selectedCreateTokens(): Set<string> {
    const raw = (this.createForm.get('corrected_fields')?.value as string) || '';
    return new Set(this.splitTokens(raw));
  }

  loadData(): void {
    this.loading = true;
    this.pageError = emptyUiError();

    const exportedOnly =
      this.statusFilter === 'ALL' ? undefined : this.statusFilter === 'EXPORTED';

    forkJoin({
      summary: this.hitlService.getSummary(),
      list: this.hitlService.getFeedbacks(exportedOnly, this.page, this.size, this.keyword)
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ summary, list }) => {
          this.loading = false;
          this.summary = summary.data ?? null;
          this.feedbacks = list.data?.content || [];
          this.totalElements = list.data?.total_elements || 0;
        },
        error: (err) => {
          this.loading = false;
          this.pageError = toUiError(
            this.apiError.normalize(err, 'Không tải được dữ liệu HITL feedback.')
          );
        }
      });
  }

  onStatusFilterChange(nextFilter: HitlExportFilter): void {
    this.statusFilter = nextFilter;
    this.page = 0;
    this.loadData();
  }

  onSearchSubmit(): void {
    this.page = 0;
    this.loadData();
  }

  clearSearch(): void {
    if (!this.keyword) {
      return;
    }
    this.keyword = '';
    this.page = 0;
    this.loadData();
  }

  onPageChange(nextPage: number): void {
    this.page = nextPage;
    this.loadData();
  }

  onPageSizeChange(nextSize: number): void {
    this.size = nextSize;
    this.page = 0;
    this.loadData();
  }

  openDetail(item: HitlFeedbackResponse): void {
    this.selectedFeedback = item;
  }

  closeDetail(): void {
    this.selectedFeedback = null;
  }

  openCreateModal(): void {
    this.saveError = emptyUiError();
    this.createForm.reset({
      raw_text: '',
      engine_used: 'M3_hybrid_ner_norm',
      draft_order_id: '',
      corrected_fields: '',
      predicted_json: '',
      corrected_json: ''
    });
    this.createModalOpen = true;
  }

  closeCreateModal(): void {
    this.createModalOpen = false;
    this.saveError = emptyUiError();
  }

  toggleFieldToken(token: string): void {
    const tokens = new Set(this.selectedCreateTokens);
    if (tokens.has(token)) {
      tokens.delete(token);
    } else {
      tokens.add(token);
    }
    this.createForm.patchValue({
      corrected_fields: Array.from(tokens).join(',')
    });
  }

  saveNewFeedback(): void {
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }

    const v = this.createForm.value;
    const payload: CreateHitlFeedbackRequest = {
      raw_text: (v.raw_text || '').trim(),
      engine_used: (v.engine_used || 'M3_hybrid_ner_norm').trim()
    };
    if (v.draft_order_id?.trim()) {
      payload.draft_order_id = v.draft_order_id.trim();
    }
    if (v.corrected_fields?.trim()) {
      payload.corrected_fields = v.corrected_fields.trim();
    }
    if (v.predicted_json?.trim()) {
      payload.predicted_json = v.predicted_json.trim();
    }
    if (v.corrected_json?.trim()) {
      payload.corrected_json = v.corrected_json.trim();
    }

    this.saving = true;
    this.saveError = emptyUiError();

    this.hitlService
      .recordFeedback(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.saving = false;
          this.createModalOpen = false;
          this.toastr.success('Đã ghi nhận mẫu HITL feedback vào tập dữ liệu.');
          this.page = 0;
          this.loadData();
        },
        error: (err) => {
          this.saving = false;
          this.saveError = toUiError(
            this.apiError.normalize(err, 'Không lưu được mẫu HITL feedback.')
          );
        }
      });
  }

  exportDataset(singleId?: string): void {
    this.exporting = true;
    this.hitlService
      .exportDataset({
        ids: singleId ? [singleId] : undefined,
        include_already_exported: singleId ? true : this.includeAlreadyExported,
        mark_exported: true
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.exporting = false;
          const result = res.data;
          if (!result || result.exported_count <= 0 || !result.jsonl_content) {
            this.toastr.warning('Không có mẫu HITL nào phù hợp để xuất JSONL.');
            return;
          }
          this.downloadJsonlFile(result.filename || 'voie_hitl_dataset.jsonl', result.jsonl_content);
          this.toastr.success(
            `Đã xuất ${result.exported_count} mẫu HITL ra tệp ${result.filename}.`
          );
          this.loadData();
        },
        error: (err) => {
          this.exporting = false;
          const normalized = this.apiError.normalize(err, 'Không thể xuất dataset JSONL.');
          this.toastr.error(normalized.message);
        }
      });
  }

  openDeleteConfirm(item: HitlFeedbackResponse): void {
    this.pendingDelete = item;
  }

  closeDeleteConfirm(): void {
    this.pendingDelete = null;
  }

  confirmDelete(): void {
    if (!this.pendingDelete) {
      return;
    }
    const target = this.pendingDelete;
    this.deleting = true;

    this.hitlService
      .deleteFeedback(target.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.deleting = false;
          this.pendingDelete = null;
          if (this.selectedFeedback?.id === target.id) {
            this.selectedFeedback = null;
          }
          if (this.feedbacks.length === 1 && this.page > 0) {
            this.page -= 1;
          }
          this.toastr.success('Đã xóa mẫu HITL feedback.');
          this.loadData();
        },
        error: (err) => {
          this.deleting = false;
          const normalized = this.apiError.normalize(err, 'Không thể xóa mẫu HITL.');
          this.toastr.error(normalized.message);
        }
      });
  }

  tokenizeFields(raw: string | null | undefined): Array<{ token: string; label: string }> {
    return this.splitTokens(raw).map((token) => ({
      token,
      label: this.resolveFieldDisplay(token)
    }));
  }

  formatJsonPretty(raw: string | null | undefined): string {
    if (!raw || !raw.trim()) {
      return '— (Không có dữ liệu JSON)';
    }
    try {
      return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      return raw;
    }
  }

  protected downloadJsonlFile(filename: string, content: string): void {
    const blob = new Blob([content], { type: 'application/x-ndjson;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }

  private splitTokens(raw: string | null | undefined): string[] {
    if (!raw || !raw.trim()) {
      return [];
    }
    return raw
      .split(',')
      .map((part) => part.trim().toUpperCase())
      .filter((part, idx, arr) => part.length > 0 && arr.indexOf(part) === idx);
  }

  private resolveFieldDisplay(token: string): string {
    const key = (token || '').trim().toUpperCase();
    if (EXTRA_FIELD_LABELS[key]) {
      return `${EXTRA_FIELD_LABELS[key]} (${key})`;
    }
    const meta = getEntityLabelMeta(key);
    return meta.shortVi !== key ? `${meta.fullVi} (${key})` : key;
  }
}
