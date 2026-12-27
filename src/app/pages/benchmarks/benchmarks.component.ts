import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, forkJoin, takeUntil } from 'rxjs';
import {
  BenchmarkLiveEvalResponse,
  BenchmarkLiveSampleResultResponse,
  BenchmarkSplitMetrics,
  BenchmarksResponse,
  ErrorSampleItem,
  QuickSample
} from '../../dto/response/Reference/ReferenceDataResponse';
import { UiErrorState, emptyUiError, toUiError } from '../../helper/catalog-utils';
import {
  HighlightedTextSegment,
  buildHighlightedSegments,
  getEntityLabelMeta
} from '../../helper/evidence-highlight-utils';
import { ReferenceDataService } from '../../service/ReferenceDataService/reference-data.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';

export type BenchmarkSplitKey = 'test_independent' | 'val' | 'test_internal';

export interface MethodComparisonRow {
  methodKey: string;
  methodLabel: string;
  isPrimary: boolean;
  metrics: BenchmarkSplitMetrics;
}

export interface LabelComparisonRow {
  label: string;
  displayName: string;
  m1F1: number;
  m2F1: number;
  m3F1: number;
  gainVsM1: number;
}

export interface SliceComparisonRow {
  sliceKey: string;
  displayName: string;
  count: number;
  m1F1: number;
  m2F1: number;
  m3F1: number;
  m3NormEm: number;
  m3RecordEm: number;
}

const METHOD_META: Array<{ key: string; label: string; isPrimary: boolean }> = [
  { key: 'M1_baseline_regex', label: 'M1 Baseline Regex', isPrimary: false },
  { key: 'M2_ner_perceptron', label: 'M2 BIO-NER Perceptron', isPrimary: false },
  { key: 'M3_hybrid_ner_norm', label: 'M3 Hybrid NER + Norm', isPrimary: true }
];

const ENTITY_ORDER = [
  'ITEM',
  'ATTR_COLOR',
  'ATTR_SIZE',
  'QTY',
  'NAME',
  'PHONE',
  'ADDR',
  'TIME',
  'PRICE_NOTE'
];

const SLICE_LABELS: Record<string, string> = {
  accented: 'Có dấu chuẩn',
  unaccented: 'Không dấu',
  abbreviation: 'Viết tắt / Teencode',
  missing_fields: 'Thiếu thông tin',
  ambiguous: 'Mơ hồ',
  out_of_catalog: 'Ngoài danh mục',
  typo: 'Lỗi gõ nhẹ',
  price_note: 'Ghi chú giá'
};

@Component({
  selector: 'app-benchmarks',
  templateUrl: './benchmarks.component.html',
  styleUrls: ['./benchmarks.component.css']
})
export class BenchmarksComponent implements OnInit, OnDestroy {
  readonly splitOptions: Array<{ key: BenchmarkSplitKey; label: string; countHint: string }> = [
    { key: 'test_independent', label: 'Kiểm thử độc lập (test_independent)', countHint: '120 mẫu' },
    { key: 'val', label: 'Thẩm định (val)', countHint: '110 mẫu' },
    { key: 'test_internal', label: 'Kiểm thử nội bộ (test_internal)', countHint: '110 mẫu' }
  ];

  readonly phenomenonOptions: Array<{ value: string; label: string }> = [
    { value: 'ALL', label: 'Tất cả 32 mẫu kiểm định chuẩn' },
    ...Object.entries(SLICE_LABELS).map(([value, label]) => ({ value, label }))
  ];

  loading = false;
  evaluating = false;
  pageError: UiErrorState = emptyUiError();
  evalError: UiErrorState = emptyUiError();

  benchmarks: BenchmarksResponse | null = null;
  quickSamples: QuickSample[] = [];
  conversationCount = 0;

  selectedSplit: BenchmarkSplitKey = 'test_independent';
  selectedPhenomenon = 'ALL';
  customText = '';
  useLlmEval = false;
  showErrorSamples = false;

  liveEval: BenchmarkLiveEvalResponse | null = null;
  inspectedSample: BenchmarkLiveSampleResultResponse | null = null;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private referenceDataService: ReferenceDataService,
    private apiError: ApiErrorService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.loadBenchmarks();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get methodRows(): MethodComparisonRow[] {
    if (!this.benchmarks?.results) {
      return [];
    }
    return METHOD_META.map((meta) => {
      const splitMap = this.benchmarks?.results?.[meta.key];
      const metrics = splitMap?.[this.selectedSplit];
      return metrics ? { methodKey: meta.key, methodLabel: meta.label, isPrimary: meta.isPrimary, metrics } : null;
    }).filter((row): row is MethodComparisonRow => row !== null);
  }

  get m3ActiveMetrics(): BenchmarkSplitMetrics | null {
    return this.benchmarks?.results?.['M3_hybrid_ner_norm']?.[this.selectedSplit] ?? null;
  }

  get m1ActiveMetrics(): BenchmarkSplitMetrics | null {
    return this.benchmarks?.results?.['M1_baseline_regex']?.[this.selectedSplit] ?? null;
  }

  get m3DeltaMicroF1(): string {
    const m3 = this.m3ActiveMetrics?.span_micro?.f1;
    const m1 = this.m1ActiveMetrics?.span_micro?.f1;
    if (m3 === undefined || m1 === undefined) {
      return '—';
    }
    const diff = (m3 - m1) * 100;
    return `${diff >= 0 ? '+' : ''}${diff.toFixed(2)} đ% vs M1`;
  }

  get labelRows(): LabelComparisonRow[] {
    const m1 = this.benchmarks?.results?.['M1_baseline_regex']?.[this.selectedSplit]?.per_label;
    const m2 = this.benchmarks?.results?.['M2_ner_perceptron']?.[this.selectedSplit]?.per_label;
    const m3 = this.benchmarks?.results?.['M3_hybrid_ner_norm']?.[this.selectedSplit]?.per_label;
    if (!m1 || !m2 || !m3) {
      return [];
    }
    return ENTITY_ORDER.map((label) => {
      const f1 = m1[label]?.f1 ?? 0;
      const f2 = m2[label]?.f1 ?? 0;
      const f3 = m3[label]?.f1 ?? 0;
      const meta = getEntityLabelMeta(label);
      return {
        label,
        displayName: `${meta.fullVi} (${meta.label})`,
        m1F1: f1,
        m2F1: f2,
        m3F1: f3,
        gainVsM1: f3 - f1
      };
    });
  }

  get sliceRows(): SliceComparisonRow[] {
    const m1Slices = this.benchmarks?.results?.['M1_baseline_regex']?.[this.selectedSplit]?.by_slice;
    const m2Slices = this.benchmarks?.results?.['M2_ner_perceptron']?.[this.selectedSplit]?.by_slice;
    const m3Slices = this.benchmarks?.results?.['M3_hybrid_ner_norm']?.[this.selectedSplit]?.by_slice;
    if (!m3Slices) {
      return [];
    }
    return Object.keys(m3Slices).map((sliceKey) => ({
      sliceKey,
      displayName: SLICE_LABELS[sliceKey] || sliceKey,
      count: m3Slices[sliceKey].count,
      m1F1: m1Slices?.[sliceKey]?.span_micro_f1 ?? 0,
      m2F1: m2Slices?.[sliceKey]?.span_micro_f1 ?? 0,
      m3F1: m3Slices[sliceKey].span_micro_f1,
      m3NormEm: m3Slices[sliceKey].normalized_em,
      m3RecordEm: m3Slices[sliceKey].record_em
    }));
  }

  get activeErrorSamples(): ErrorSampleItem[] {
    return this.m3ActiveMetrics?.error_samples ?? [];
  }

  get inspectedSegments(): HighlightedTextSegment[] {
    if (!this.inspectedSample) {
      return [];
    }
    const spans = this.inspectedSample.extraction?.spans ?? [];
    return buildHighlightedSegments(this.inspectedSample.text, spans);
  }

  loadBenchmarks(): void {
    this.loading = true;
    this.pageError = emptyUiError();

    forkJoin({
      benchmarks: this.referenceDataService.getBenchmarks(),
      samples: this.referenceDataService.getSamples(),
      conversations: this.referenceDataService.getConversations()
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ benchmarks, samples, conversations }) => {
          this.loading = false;
          this.benchmarks = benchmarks.data ?? null;
          this.quickSamples = samples.data?.samples ?? [];
          this.conversationCount = conversations.data?.conversations?.length ?? 0;
        },
        error: (err) => {
          this.loading = false;
          this.pageError = toUiError(
            this.apiError.normalize(err, 'Không tải được dữ liệu bảng điểm thực nghiệm.')
          );
        }
      });
  }

  onSplitChange(split: BenchmarkSplitKey): void {
    this.selectedSplit = split;
  }

  applyQuickSample(sample: QuickSample): void {
    this.customText = sample.text;
  }

  runSuiteEvaluation(): void {
    this.executeEvaluation({
      phenomenon: this.selectedPhenomenon,
      use_llm: this.useLlmEval
    });
  }

  runCustomEvaluation(): void {
    const trimmed = this.customText.trim();
    if (!trimmed) {
      this.toastr.warning('Vui lòng nhập hoặc chọn 1 câu nhắn mẫu để chạy thử nghiệm M3.');
      return;
    }
    this.executeEvaluation({
      custom_text: trimmed,
      use_llm: this.useLlmEval
    });
  }

  inspectSample(sample: BenchmarkLiveSampleResultResponse): void {
    this.inspectedSample = sample;
  }

  closeInspect(): void {
    this.inspectedSample = null;
  }

  formatPercent(ratio: number | null | undefined): string {
    if (ratio === null || ratio === undefined || !Number.isFinite(ratio)) {
      return '—';
    }
    return `${(ratio * 100).toFixed(2)}%`;
  }

  toWidthPercent(ratio: number | null | undefined): number {
    if (ratio === null || ratio === undefined || !Number.isFinite(ratio)) {
      return 0;
    }
    return Math.max(0, Math.min(100, Math.round(ratio * 100)));
  }

  formatValue(val: unknown): string {
    if (val === null || val === undefined || val === '') {
      return '—';
    }
    return String(val);
  }

  private executeEvaluation(payload: {
    phenomenon?: string;
    custom_text?: string;
    use_llm: boolean;
  }): void {
    this.evaluating = true;
    this.evalError = emptyUiError();

    this.referenceDataService
      .evaluateLiveM3(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.evaluating = false;
          this.liveEval = res.data ?? null;
          this.inspectedSample =
            this.liveEval && this.liveEval.results.length === 1 ? this.liveEval.results[0] : null;
          this.toastr.success(
            `Đã chấm điểm trực tiếp ${this.liveEval?.total_samples ?? 0} mẫu bằng engine M3 (${this.liveEval?.avg_latency_ms ?? 0} ms/mẫu).`
          );
        },
        error: (err) => {
          this.evaluating = false;
          this.evalError = toUiError(
            this.apiError.normalize(err, 'Không thể chạy đánh giá trực tiếp engine M3.')
          );
        }
      });
  }
}
