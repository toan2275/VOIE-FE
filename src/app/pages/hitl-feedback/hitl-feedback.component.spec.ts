import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { of } from 'rxjs';
import { ApiResponse } from '../../dto/response/ApiResponse';
import { DEFAULT_CATALOG_PAGE_SIZE } from '../../helper/catalog-utils';
import {
  HitlFeedbackExportResponse,
  HitlFeedbackResponse,
  HitlFeedbackSummaryResponse
} from '../../dto/response/Hitl/HitlFeedbackResponse';
import { PageResponse } from '../../dto/response/PageResponse';
import { HitlFeedbackService } from '../../service/HitlService/hitl-feedback.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';
import { ErrorBannerComponent } from '../../share/error-banner/error-banner.component';
import { ModalDialogComponent } from '../../share/modal-dialog/modal-dialog.component';
import { PaginationComponent } from '../../share/pagination/pagination.component';
import { HitlFeedbackComponent } from './hitl-feedback.component';

describe('HitlFeedbackComponent', () => {
  let component: HitlFeedbackComponent;
  let fixture: ComponentFixture<HitlFeedbackComponent>;
  let hitlSvcSpy: jasmine.SpyObj<HitlFeedbackService>;
  let toastrSpy: jasmine.SpyObj<ToastrService>;

  const wrap = <T>(data: T): ApiResponse<T> => ({
    success: true,
    error_code: null,
    message: 'OK',
    data,
    field_errors: null,
    timestamp: '2026-12-27T00:00:00Z'
  });

  const sampleItem: HitlFeedbackResponse = {
    id: 'fb-1',
    draft_order_id: 'ord-1',
    draft_order_code: 'ORD-0001',
    raw_text: 'Cho minh 2 ao polo trang size L den 120 Cau Giay 0912345678',
    engine_used: 'M3_hybrid_ner_norm',
    predicted_json: '{"items":[{"size":"M"}]}',
    corrected_json: '{"items":[{"size":"L","qty":2}]}',
    corrected_fields: 'ATTR_SIZE,QTY',
    reviewed_by: 'staff',
    exported_to_dataset: false,
    created_at: '2026-12-27T10:00:00'
  };

  const sampleSummary: HitlFeedbackSummaryResponse = {
    total_count: 3,
    pending_export_count: 2,
    exported_count: 1,
    field_error_breakdown: {
      ATTR_SIZE: 2,
      QTY: 1
    },
    engine_breakdown: {
      M3_hybrid_ner_norm: 3
    }
  };

  const samplePage: PageResponse<HitlFeedbackResponse> = {
    content: [sampleItem],
    page: 0,
    size: DEFAULT_CATALOG_PAGE_SIZE,
    total_elements: 1,
    total_pages: 1,
    is_first: true,
    is_last: true
  };

  beforeEach(async () => {
    hitlSvcSpy = jasmine.createSpyObj<HitlFeedbackService>('HitlFeedbackService', [
      'getFeedbacks',
      'getSummary',
      'recordFeedback',
      'exportDataset',
      'deleteFeedback'
    ]);
    toastrSpy = jasmine.createSpyObj<ToastrService>('ToastrService', ['success', 'warning', 'error']);

    hitlSvcSpy.getSummary.and.returnValue(of(wrap(sampleSummary)));
    hitlSvcSpy.getFeedbacks.and.returnValue(of(wrap(samplePage)));
    hitlSvcSpy.recordFeedback.and.returnValue(of(wrap(sampleItem)));
    hitlSvcSpy.exportDataset.and.returnValue(
      of(
        wrap<HitlFeedbackExportResponse>({
          exported_count: 1,
          filename: 'voie_hitl_dataset_2026-12-27.jsonl',
          marked_exported: true,
          jsonl_content: '{"id":"fb-1"}\n'
        })
      )
    );
    hitlSvcSpy.deleteFeedback.and.returnValue(of(wrap(undefined as unknown as void)));

    await TestBed.configureTestingModule({
      declarations: [
        HitlFeedbackComponent,
        ErrorBannerComponent,
        ModalDialogComponent,
        PaginationComponent
      ],
      imports: [FormsModule, ReactiveFormsModule],
      providers: [
        { provide: HitlFeedbackService, useValue: hitlSvcSpy },
        { provide: ToastrService, useValue: toastrSpy },
        ApiErrorService
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(HitlFeedbackComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should load HITL summary and paginated feedbacks on init', () => {
    expect(hitlSvcSpy.getSummary).toHaveBeenCalled();
    expect(hitlSvcSpy.getFeedbacks).toHaveBeenCalledWith(undefined, 0, DEFAULT_CATALOG_PAGE_SIZE, '');
    expect(component.summary?.pending_export_count).toBe(2);
    expect(component.feedbacks.length).toBe(1);
    expect(component.breakdownRows.length).toBe(2);
  });

  it('should filter by export status and keyword search', () => {
    hitlSvcSpy.getFeedbacks.calls.reset();
    component.keyword = 'polo';
    component.onStatusFilterChange('PENDING');

    expect(hitlSvcSpy.getFeedbacks).toHaveBeenCalledWith(false, 0, DEFAULT_CATALOG_PAGE_SIZE, 'polo');
  });

  it('should record new manual feedback with toggled field tokens', () => {
    component.openCreateModal();
    component.createForm.patchValue({
      raw_text: '1 ao thun den size M'
    });
    component.toggleFieldToken('ITEM');
    component.toggleFieldToken('ATTR_COLOR');
    component.saveNewFeedback();

    expect(hitlSvcSpy.recordFeedback).toHaveBeenCalledWith({
      raw_text: '1 ao thun den size M',
      engine_used: 'M3_hybrid_ner_norm',
      corrected_fields: 'ITEM,ATTR_COLOR'
    });
    expect(toastrSpy.success).toHaveBeenCalled();
    expect(component.createModalOpen).toBeFalse();
  });

  it('should export JSONL dataset and trigger file download', () => {
    const downloadSpy = spyOn<any>(component, 'downloadJsonlFile');
    component.exportDataset();

    expect(hitlSvcSpy.exportDataset).toHaveBeenCalledWith({
      ids: undefined,
      include_already_exported: false,
      mark_exported: true
    });
    expect(downloadSpy).toHaveBeenCalledWith('voie_hitl_dataset_2026-12-27.jsonl', '{"id":"fb-1"}\n');
    expect(toastrSpy.success).toHaveBeenCalled();
  });

  it('should delete HITL sample after confirmation', () => {
    component.openDeleteConfirm(sampleItem);
    component.confirmDelete();

    expect(hitlSvcSpy.deleteFeedback).toHaveBeenCalledWith('fb-1');
    expect(component.pendingDelete).toBeNull();
    expect(toastrSpy.success).toHaveBeenCalled();
  });
});
