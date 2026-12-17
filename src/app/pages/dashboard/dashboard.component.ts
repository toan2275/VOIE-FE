import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import {
  DailyMetricPoint,
  ReportSummaryResponse
} from '../../dto/response/Report/ReportResponse';
import {
  UiErrorState,
  emptyUiError,
  formatVnd,
  toUiError
} from '../../helper/catalog-utils';
import { ReportService } from '../../service/ReportService/report.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';

interface ChartBarPoint {
  point: DailyMetricPoint;
  xCenter: number;
  barX: number;
  barY: number;
  barWidth: number;
  barHeight: number;
  lineY: number;
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, OnDestroy {
  readonly formatCurrency = formatVnd;
  readonly rangeOptions: Array<{ label: string; days: number | null }> = [
    { label: '7 ngày qua', days: 7 },
    { label: '30 ngày qua', days: 30 },
    { label: 'Tất cả thời gian', days: null }
  ];

  selectedDays: number | null = 7;
  loading = false;
  errorState: UiErrorState = emptyUiError();
  summary: ReportSummaryResponse | null = null;
  hoveredBarIndex: number | null = null;

  // SVG chart geometry (viewBox 0 0 640 240)
  readonly chartWidth = 640;
  readonly chartHeight = 240;
  readonly padLeft = 42;
  readonly padRight = 18;
  readonly padTop = 18;
  readonly padBottom = 32;

  chartBars: ChartBarPoint[] = [];
  revenueLinePoints = '';
  yAxisTicks: Array<{ value: number; y: number }> = [];

  private readonly destroy$ = new Subject<void>();

  constructor(
    private reportService: ReportService,
    private apiError: ApiErrorService
  ) {}

  ngOnInit(): void {
    this.loadSummary();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onRangeChange(days: number | null): void {
    this.selectedDays = days;
    this.loadSummary();
  }

  loadSummary(): void {
    this.loading = true;
    this.errorState = emptyUiError();
    this.hoveredBarIndex = null;

    this.reportService
      .getSummary(this.selectedDays)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.loading = false;
          this.summary = res.data ?? null;
          this.rebuildChart(this.summary?.daily_series || []);
        },
        error: (err) => {
          this.loading = false;
          this.errorState = toUiError(
            this.apiError.normalize(err, 'Không tải được dữ liệu Dashboard từ máy chủ.')
          );
        }
      });
  }

  get hoveredPoint(): ChartBarPoint | null {
    if (this.hoveredBarIndex === null) {
      return null;
    }
    return this.chartBars[this.hoveredBarIndex] || null;
  }

  getInitial(name?: string | null): string {
    const clean = (name || '').trim();
    return clean ? clean.charAt(0).toUpperCase() : '?';
  }

  getCommentStatusLabel(status?: string | null): string {
    switch ((status || '').toUpperCase()) {
      case 'SENT':
      case 'APPROVED':
        return 'Đã xử lý';
      case 'IGNORED':
        return 'Bỏ qua';
      default:
        return 'Đang xử lý';
    }
  }

  getCommentStatusClass(status?: string | null): string {
    switch ((status || '').toUpperCase()) {
      case 'SENT':
      case 'APPROVED':
        return 'badge-success';
      case 'IGNORED':
        return 'badge-draft';
      default:
        return 'badge-warning';
    }
  }

  getOrderStatusLabel(status?: string | null): string {
    switch ((status || '').toUpperCase()) {
      case 'CONFIRMED':
        return 'Đã chốt đơn';
      case 'REJECTED':
        return 'Từ chối';
      case 'CANCELLED':
        return 'Đã hủy';
      default:
        return 'Chờ duyệt';
    }
  }

  getOrderStatusClass(status?: string | null): string {
    switch ((status || '').toUpperCase()) {
      case 'CONFIRMED':
        return 'badge-success';
      case 'REJECTED':
        return 'badge-danger';
      case 'CANCELLED':
        return 'badge-draft';
      default:
        return 'badge-warning';
    }
  }

  private rebuildChart(series: DailyMetricPoint[]): void {
    const plotWidth = this.chartWidth - this.padLeft - this.padRight;
    const plotHeight = this.chartHeight - this.padTop - this.padBottom;
    const baselineY = this.padTop + plotHeight;

    if (!series.length) {
      this.chartBars = [];
      this.revenueLinePoints = '';
      this.yAxisTicks = [];
      return;
    }

    const maxOrders = Math.max(4, ...series.map((d) => d.order_count || 0));
    const niceMaxOrders = Math.ceil(maxOrders / 4) * 4;
    const maxRevenue = Math.max(100_000, ...series.map((d) => d.revenue_vnd || 0));

    this.yAxisTicks = [0, 1, 2, 3, 4].map((step) => {
      const value = Math.round((niceMaxOrders * step) / 4);
      const y = baselineY - (plotHeight * step) / 4;
      return { value, y };
    });

    const slotWidth = plotWidth / series.length;
    const barWidth = Math.min(34, Math.max(8, slotWidth * 0.48));

    this.chartBars = series.map((point, idx) => {
      const xCenter = this.padLeft + slotWidth * idx + slotWidth / 2;
      const barHeight = Math.max(
        point.order_count > 0 ? 4 : 0,
        (point.order_count / niceMaxOrders) * plotHeight
      );
      const barY = baselineY - barHeight;
      const lineY = baselineY - (point.revenue_vnd / maxRevenue) * (plotHeight * 0.92);
      return {
        point,
        xCenter,
        barX: xCenter - barWidth / 2,
        barY,
        barWidth,
        barHeight,
        lineY
      };
    });

    this.revenueLinePoints = this.chartBars
      .map((b) => `${b.xCenter.toFixed(1)},${b.lineY.toFixed(1)}`)
      .join(' ');
  }
}
