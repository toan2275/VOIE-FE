import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { of } from 'rxjs';
import { ApiResponse } from '../../dto/response/ApiResponse';
import {
  BenchmarkLiveEvalResponse,
  BenchmarkSplitMetrics,
  BenchmarksResponse,
  ConversationsDocResponse,
  QuickSamplesResponse
} from '../../dto/response/Reference/ReferenceDataResponse';
import { ReferenceDataService } from '../../service/ReferenceDataService/reference-data.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';
import { ErrorBannerComponent } from '../../share/error-banner/error-banner.component';
import { ModalDialogComponent } from '../../share/modal-dialog/modal-dialog.component';
import { BenchmarksComponent } from './benchmarks.component';

describe('BenchmarksComponent', () => {
  let component: BenchmarksComponent;
  let fixture: ComponentFixture<BenchmarksComponent>;
  let refSvcSpy: jasmine.SpyObj<ReferenceDataService>;
  let toastrSpy: jasmine.SpyObj<ToastrService>;

  const wrap = <T>(data: T): ApiResponse<T> => ({
    success: true,
    error_code: null,
    message: 'OK',
    data,
    field_errors: null,
    timestamp: '2026-12-27T00:00:00Z'
  });

  const makeSplit = (microF1: number, macroF1: number, recordEm: number): BenchmarkSplitMetrics => ({
    record_count: 120,
    span_micro: { tp: 100, fp: 8, fn: 8, precision: microF1, recall: microF1, f1: microF1 },
    span_macro_f1: macroF1,
    per_label: {
      ITEM: { tp: 20, fp: 1, fn: 1, precision: microF1, recall: microF1, f1: microF1 },
      ATTR_COLOR: { tp: 20, fp: 1, fn: 1, precision: microF1, recall: microF1, f1: microF1 },
      ATTR_SIZE: { tp: 20, fp: 0, fn: 0, precision: 1, recall: 1, f1: 1 },
      QTY: { tp: 20, fp: 1, fn: 1, precision: microF1, recall: microF1, f1: microF1 },
      NAME: { tp: 10, fp: 1, fn: 1, precision: microF1, recall: microF1, f1: microF1 },
      PHONE: { tp: 20, fp: 0, fn: 0, precision: 1, recall: 1, f1: 1 },
      ADDR: { tp: 20, fp: 2, fn: 2, precision: microF1, recall: microF1, f1: microF1 },
      TIME: { tp: 10, fp: 0, fn: 0, precision: 1, recall: 1, f1: 1 },
      PRICE_NOTE: { tp: 10, fp: 0, fn: 0, precision: 1, recall: 1, f1: 1 }
    },
    normalized_exact_match: microF1,
    field_status_accuracy: 0.988,
    record_exact_match: recordEm,
    false_fill_rate: 0,
    missing_detection: { tp: 50, fp: 0, fn: 1, precision: 1, recall: 0.98, f1: 0.99 },
    ambiguous_ooc_detection: { tp: 14, fp: 0, fn: 1, precision: 1, recall: 0.93, f1: 0.964 },
    by_slice: {
      accented: {
        count: 24,
        span_micro_f1: microF1,
        normalized_em: microF1,
        record_em: recordEm,
        false_fill_rate: 0
      }
    },
    error_samples: [
      {
        id: 'VOIE-IND-0009',
        phenomenon: 'accented',
        text: 'Alo shop oi',
        mismatches: [
          {
            field: 'ADDR',
            gold_status: 'FOUND',
            gold_norm: '11 Phan Chu Trinh',
            pred_status: 'FOUND',
            pred_norm: 'Alo shop oi'
          }
        ]
      }
    ]
  });

  const sampleBenchmarks: BenchmarksResponse = {
    experiment_suite: 'VOIE_Step3_Extraction_Comparison',
    train_records: 380,
    train_duration_ms: 1744,
    results: {
      M1_baseline_regex: {
        test_independent: makeSplit(0.8457, 0.8347, 0.225),
        val: makeSplit(0.8669, 0.8666, 0.2182)
      },
      M2_ner_perceptron: {
        test_independent: makeSplit(0.8939, 0.9115, 0.6667),
        val: makeSplit(0.9838, 0.9874, 0.8909)
      },
      M3_hybrid_ner_norm: {
        test_independent: makeSplit(0.9286, 0.9412, 0.775),
        val: makeSplit(0.9858, 0.989, 0.9727)
      }
    }
  };

  const sampleLiveEval: BenchmarkLiveEvalResponse = {
    engine: 'M3_hybrid_ner_norm',
    phenomenon_filter: 'ALL',
    total_samples: 1,
    record_exact_match_count: 1,
    record_exact_match_rate: 1,
    field_status_accuracy: 1,
    normalized_exact_match: 1,
    false_fill_rate: 0,
    total_latency_ms: 4.5,
    avg_latency_ms: 4.5,
    results: [
      {
        id: 'VOIE-0051',
        phenomenon: 'accented',
        text: 'Cho 1 ao polo den size L',
        order_status: 'MISSING_CONTACT',
        matched_fields: 9,
        total_comparable_fields: 9,
        record_exact_match: true,
        status_match: true,
        false_fill: false,
        latency_ms: 4.5,
        comparisons: [
          {
            field: 'ITEM',
            gold_status: 'FOUND',
            gold_normalized: 'PL-01',
            pred_status: 'FOUND',
            pred_normalized: 'PL-01',
            status_matched: true,
            value_matched: true
          }
        ]
      }
    ]
  };

  beforeEach(async () => {
    refSvcSpy = jasmine.createSpyObj<ReferenceDataService>('ReferenceDataService', [
      'getBenchmarks',
      'getSamples',
      'getConversations',
      'evaluateLiveM3'
    ]);
    toastrSpy = jasmine.createSpyObj<ToastrService>('ToastrService', ['success', 'warning', 'error']);

    refSvcSpy.getBenchmarks.and.returnValue(of(wrap(sampleBenchmarks)));
    refSvcSpy.getSamples.and.returnValue(
      of(wrap<QuickSamplesResponse>({ samples: [{ label: 'Có dấu #1', text: 'Cho 1 áo polo đen' }] }))
    );
    refSvcSpy.getConversations.and.returnValue(
      of(
        wrap<ConversationsDocResponse>({
          version: '1.0.0',
          description: 'Sample convs',
          conversations: []
        })
      )
    );
    refSvcSpy.evaluateLiveM3.and.returnValue(of(wrap(sampleLiveEval)));

    await TestBed.configureTestingModule({
      declarations: [BenchmarksComponent, ErrorBannerComponent, ModalDialogComponent],
      imports: [FormsModule],
      providers: [
        { provide: ReferenceDataService, useValue: refSvcSpy },
        { provide: ToastrService, useValue: toastrSpy },
        ApiErrorService
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BenchmarksComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should load M1/M2/M3 benchmarks, quick samples and compute label/slice rows', () => {
    expect(refSvcSpy.getBenchmarks).toHaveBeenCalled();
    expect(component.methodRows.length).toBe(3);
    expect(component.labelRows.length).toBe(9);
    expect(component.sliceRows.length).toBe(1);
    expect(component.m3ActiveMetrics?.span_micro.f1).toBe(0.9286);
  });

  it('should switch dataset split and recalculate comparison metrics', () => {
    component.onSplitChange('val');
    expect(component.selectedSplit).toBe('val');
    expect(component.m3ActiveMetrics?.record_exact_match).toBe(0.9727);
  });

  it('should run live M3 evaluation on suite and custom text', () => {
    component.selectedPhenomenon = 'accented';
    component.runSuiteEvaluation();

    expect(refSvcSpy.evaluateLiveM3).toHaveBeenCalledWith({
      phenomenon: 'accented',
      use_llm: false
    });
    expect(component.liveEval?.total_samples).toBe(1);
    expect(toastrSpy.success).toHaveBeenCalled();

    component.applyQuickSample({ label: 'Mẫu 1', text: '2 ao thun trang M' });
    component.runCustomEvaluation();
    expect(refSvcSpy.evaluateLiveM3).toHaveBeenCalledWith({
      custom_text: '2 ao thun trang M',
      use_llm: false
    });
  });
});
