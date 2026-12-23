import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { ReportSummaryResponse } from '../../dto/response/Report/ReportResponse';
import {
  UiErrorState,
  emptyUiError,
  formatVnd,
  toUiError
} from '../../helper/catalog-utils';
import {
  CUSTOMER_TIER_OPTIONS,
  getCustomerTierBadgeClass
} from '../../helper/customer-tier-utils';
import { getEntityLabelMeta } from '../../helper/evidence-highlight-utils';
import { ReportService } from '../../service/ReportService/report.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';

interface BreakdownRow {
  key: string;
  label: string;
  count: number;
  percent: number;
  badgeClass?: string;
}

@Component({
  selector: 'app-reports',
  templateUrl: './reports.component.html',
  styleUrls: ['./reports.component.css']
})
export class ReportsComponent implements OnInit, OnDestroy {
  readonly formatCurrency = formatVnd;
  readonly rangeOptions: Array<{ label: string; days: number | null }> = [
    { label: '7 ngày qua', days: 7 },
    { label: '30 ngày qua', days: 30 },
    { label: 'Tất cả thời gian', days: null }
  ];

  selectedDays: number | null = 30;
  loading = false;
  errorState: UiErrorState = emptyUiError();
  summary: ReportSummaryResponse | null = null;

  tierRows: BreakdownRow[] = [];
  fieldErrorRows: BreakdownRow[] = [];

  private readonly destroy$ = new Subject<void>();

  constructor(
    private reportService: ReportService,
    private apiError: ApiErrorService
  ) {}

  ngOnInit(): void {
    this.loadReport();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onRangeChange(days: number | null): void {
    this.selectedDays = days;
    this.loadReport();
  }

  loadReport(): void {
    this.loading = true;
    this.errorState = emptyUiError();

    this.reportService
      .getSummary(this.selectedDays)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.loading = false;
          this.summary = res.data ?? null;
          this.buildBreakdowns(this.summary);
        },
        error: (err) => {
          this.loading = false;
          this.errorState = toUiError(
            this.apiError.normalize(err, 'Không tải được báo cáo vận hành từ máy chủ.')
          );
        }
      });
  }

  private buildBreakdowns(data: ReportSummaryResponse | null): void {
    if (!data) {
      this.tierRows = [];
      this.fieldErrorRows = [];
      return;
    }

    const totalCustomers = Math.max(1, data.total_customers || 0);
    const tierMap = data.customer_tier_breakdown || {};
    this.tierRows = CUSTOMER_TIER_OPTIONS.map((opt) => {
      const count = tierMap[opt.value] || 0;
      return {
        key: opt.value,
        label: opt.label,
        count,
        percent: data.total_customers > 0 ? Math.round((count * 100) / totalCustomers) : 0,
        badgeClass: getCustomerTierBadgeClass(opt.value)
      };
    });

    const errMap = data.field_error_breakdown || {};
    const entries = Object.entries(errMap);
    const maxErr = Math.max(1, ...entries.map(([, c]) => c));
    this.fieldErrorRows = entries.map(([field, count]) => ({
      key: field,
      label: this.resolveFieldDisplayLabel(field),
      count,
      percent: Math.round((count * 100) / maxErr)
    }));
  }

  private resolveFieldDisplayLabel(field: string): string {
    const normalized = field.trim().toLowerCase();
    if (normalized === 'shipping_address') return 'Địa chỉ giao hàng';
    if (normalized === 'customer_name') return 'Tên khách hàng';
    if (normalized === 'phone') return 'Số điện thoại';
    const meta = getEntityLabelMeta(field);
    return meta.fullVi !== field.toUpperCase() ? `${meta.fullVi} (${meta.label})` : field;
  }
}
