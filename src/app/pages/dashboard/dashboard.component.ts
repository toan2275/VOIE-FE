import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, catchError, finalize, of, takeUntil } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { HealthResponse } from '../../dto/response/Health/HealthResponse';
import {
  DashboardChartPoint,
  DashboardFeaturedComment,
  DashboardRange,
  DashboardRecentOrder,
  DashboardRecentPost,
  DashboardTopProduct,
  ReportDashboardResponse
} from '../../dto/response/Report/ReportResponse';
import { SIDEBAR_NAV_SECTIONS, SidebarNavSection } from '../../helper/constraint/sidebar-nav';
import { formatVnd } from '../../helper/catalog-utils';
import { AuthService } from '../../service/AuthService/auth-service.service';
import { DraftOrderService } from '../../service/DraftOrderService/draft-order.service';
import { HealthService } from '../../service/HealthService/health.service';
import { ReportService } from '../../service/ReportService/report.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';

export interface DashboardKpiView {
  key: string;
  title: string;
  value: string;
  trendText: string;
  trendDirection: 'up' | 'down' | 'neutral';
  iconBg: string;
  iconColor: string;
  iconClass: string;
}

export interface ChartGeometryPoint {
  index: number;
  point: DashboardChartPoint;
  cx: number;
  barX: number;
  barY: number;
  barHeight: number;
  lineY: number;
  slotX: number;
  slotWidth: number;
  showLabel: boolean;
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, OnDestroy {
  readonly svgWidth = 680;
  readonly svgHeight = 245;
  readonly plotLeft = 50;
  readonly plotRight = 656;
  readonly plotTop = 20;
  readonly plotBottom = 204;

  username = '';
  roles: string[] = [];
  permissions: string[] = [];
  canReadOrders = false;
  canReviewOrders = false;
  canReadPosts = false;

  healthLoading = true;
  healthError = false;
  healthData: HealthResponse | null = null;

  dashboardLoading = false;
  dashboardError = '';
  dashboard: ReportDashboardResponse | null = null;

  activeTab: 'posts' | 'comments' | 'pancake' = 'pancake';
  selectedRange: DashboardRange = '7d';
  rangeDropdownOpen = false;
  readonly rangeOptions: Array<{ value: DashboardRange; label: string }> = [
    { value: 'today', label: 'Hôm nay' },
    { value: '7d', label: '7 ngày qua' },
    { value: '30d', label: '30 ngày qua' },
    { value: 'all', label: 'Tất cả' }
  ];

  kpis: DashboardKpiView[] = this.buildDefaultKpis();
  chartGeometry: ChartGeometryPoint[] = [];
  yAxisTicks: Array<{ value: number; y: number }> = [];
  hoveredChartIndex = 0;

  topProducts: DashboardTopProduct[] = [];
  brokenProductImages: Record<string, boolean> = {};
  featuredComments: DashboardFeaturedComment[] = [];
  recentOrders: DashboardRecentOrder[] = [];
  recentPosts: DashboardRecentPost[] = [];
  approvingOrderId: string | null = null;

  visibleNavSections: SidebarNavSection[] = [];
  private readonly allSections: SidebarNavSection[] = SIDEBAR_NAV_SECTIONS.filter(
    (sec) => sec.title !== 'Tài khoản'
  );
  private readonly destroy$ = new Subject<void>();

  constructor(
    private authService: AuthService,
    private healthService: HealthService,
    private reportService: ReportService,
    private draftOrderService: DraftOrderService,
    private apiErrorService: ApiErrorService,
    private toastr: ToastrService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.authService.authState$
      .pipe(takeUntil(this.destroy$))
      .subscribe((state) => {
        this.username = state.username || 'admin';
        this.roles = state.roles || [];
        this.permissions = state.permissions || [];
        this.canReadOrders = this.permissions.includes('PERM_ORDER_READ');
        this.canReviewOrders = this.permissions.includes('PERM_ORDER_REVIEW');
        this.canReadPosts = this.permissions.includes('PERM_POST_READ');
        this.visibleNavSections = this.filterSections(this.permissions);
      });

    this.loadHealth();
    if (this.canReadOrders) {
      this.loadDashboard();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (target && !target.closest('.dash-filter-wrap')) {
      this.rangeDropdownOpen = false;
    }
  }

  loadHealth(): void {
    this.healthLoading = true;
    this.healthError = false;
    this.healthService
      .getHealth()
      .pipe(
        takeUntil(this.destroy$),
        catchError(() => of(null))
      )
      .subscribe((res) => {
        this.healthLoading = false;
        if (res?.success && res.data?.status === 'UP') {
          this.healthData = res.data;
          this.healthError = false;
        } else {
          this.healthData = null;
          this.healthError = true;
        }
      });
  }

  loadDashboard(): void {
    if (!this.canReadOrders) {
      return;
    }
    this.dashboardLoading = true;
    this.dashboardError = '';

    this.reportService
      .getDashboard(this.selectedRange)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          this.dashboardLoading = false;
        })
      )
      .subscribe({
        next: (res) => {
          if (res?.success && res.data) {
            this.applyDashboardData(res.data);
          } else {
            this.dashboardError = res?.message || 'Không tải được dữ liệu Dashboard.';
          }
        },
        error: (err) => {
          const normalized = this.apiErrorService.normalize(err);
          this.dashboardError = normalized.message || 'Không thể tải dữ liệu thống kê từ máy chủ.';
        }
      });
  }

  get selectedRangeLabel(): string {
    return (
      this.rangeOptions.find((item) => item.value === this.selectedRange)?.label || '7 ngày qua'
    );
  }

  selectRange(range: DashboardRange): void {
    this.rangeDropdownOpen = false;
    if (this.selectedRange === range) {
      return;
    }
    this.selectedRange = range;
    this.loadDashboard();
  }

  setTab(tab: 'posts' | 'comments' | 'pancake'): void {
    this.activeTab = tab;
  }

  refreshAll(): void {
    this.loadHealth();
    if (this.canReadOrders) {
      this.loadDashboard();
    }
  }

  approveOrder(order: DashboardRecentOrder): void {
    if (!this.canReviewOrders || order.status !== 'PENDING_REVIEW' || this.approvingOrderId) {
      return;
    }
    this.approvingOrderId = order.id;
    this.draftOrderService
      .reviewOrder(order.id, {
        status: 'CONFIRMED',
        note: 'Duyệt nhanh từ Dashboard Pancake'
      })
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          this.approvingOrderId = null;
        })
      )
      .subscribe({
        next: () => {
          this.toastr.success(`Đã chốt đơn #${order.order_code}`, 'Thành công');
          this.loadDashboard();
        },
        error: (err) => {
          const normalized = this.apiErrorService.normalize(err);
          this.toastr.error(normalized.message || 'Không thể chốt đơn hàng.', 'Lỗi duyệt đơn');
        }
      });
  }

  openOrderDetail(): void {
    void this.router.navigate(['/orders']);
  }

  openCommentSource(comment: DashboardFeaturedComment): void {
    if (comment.sale_post_id) {
      void this.router.navigate(['/sale-posts'], {
        queryParams: { postId: comment.sale_post_id }
      });
      return;
    }
    void this.router.navigate(['/sale-posts']);
  }

  goToRoute(route: string): void {
    void this.router.navigate([route]);
  }

  get activeChartPoint(): ChartGeometryPoint | null {
    if (this.chartGeometry.length === 0) {
      return null;
    }
    return this.chartGeometry[this.hoveredChartIndex] || this.chartGeometry[this.chartGeometry.length - 1];
  }

  get chartLinePoints(): string {
    return this.chartGeometry.map((item) => `${item.cx.toFixed(1)},${item.lineY.toFixed(1)}`).join(' ');
  }

  get chartAreaPath(): string {
    if (this.chartGeometry.length < 2) {
      return '';
    }
    const lineSegments = this.chartGeometry
      .map((item, idx) => `${idx === 0 ? 'M' : 'L'} ${item.cx.toFixed(1)} ${item.lineY.toFixed(1)}`)
      .join(' ');
    const last = this.chartGeometry[this.chartGeometry.length - 1];
    const first = this.chartGeometry[0];
    return `${lineSegments} L ${last.cx.toFixed(1)} ${this.plotBottom} L ${first.cx.toFixed(1)} ${this.plotBottom} Z`;
  }

  get chartHasData(): boolean {
    return this.chartGeometry.some(
      (item) => item.point.order_count > 0 || item.point.revenue_vnd > 0
    );
  }

  get tooltipLeftPercent(): number {
    const active = this.activeChartPoint;
    if (!active) {
      return 50;
    }
    const pct = (active.cx / this.svgWidth) * 100;
    return Math.min(82, Math.max(18, pct));
  }

  setHoveredPoint(index: number): void {
    this.hoveredChartIndex = index;
  }

  resolveImageUrl(rawUrl: string | null | undefined): string {
    const trimmed = (rawUrl || '').trim();
    if (!trimmed) {
      return '';
    }
    if (
      trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('data:') ||
      trimmed.startsWith('assets/')
    ) {
      return trimmed;
    }
    const origin = BaseURL.API_URL.replace(/\/api\/v1\/?$/i, '');
    return trimmed.startsWith('/') ? `${origin}${trimmed}` : `${origin}/${trimmed}`;
  }

  markProductImageBroken(key: string): void {
    this.brokenProductImages[key] = true;
  }

  hasValidProductImage(product: DashboardTopProduct): boolean {
    const key = product.sku || product.product_name;
    return Boolean(product.image_url && !this.brokenProductImages[key]);
  }

  formatCurrency(amount: number | null | undefined): string {
    return `${new Intl.NumberFormat('vi-VN').format(amount ?? 0)}đ`;
  }

  formatCurrencyFull(amount: number | null | undefined): string {
    return formatVnd(amount);
  }

  formatRevenueMillions(millions: number): string {
    return `${millions.toFixed(1)}M`;
  }

  formatDateTime(iso: string | null | undefined): string {
    if (!iso) {
      return '';
    }
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) {
      return '';
    }
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${dd}/${mm} ${hh}:${min}`;
  }

  getInitial(name: string | null | undefined): string {
    const cleaned = (name || '').trim();
    return cleaned ? cleaned.charAt(0).toUpperCase() : 'K';
  }

  getAvatarBg(index: number): string {
    const palette = ['#60a5fa', '#38bdf8', '#3b82f6', '#818cf8', '#2dd4bf', '#34d399'];
    return palette[index % palette.length];
  }

  getCommentStatusLabel(comment: DashboardFeaturedComment): string {
    if (comment.draft_order_status === 'CONFIRMED' || comment.reply_status === 'REPLIED') {
      return 'Đã xử lý';
    }
    if (comment.reply_status === 'DRAFT_GENERATED' || comment.draft_order_id) {
      return 'Đã tạo nháp';
    }
    if (comment.reply_status === 'SKIPPED') {
      return 'Đã bỏ qua';
    }
    if (comment.reply_status === 'FAILED') {
      return 'Lỗi xử lý';
    }
    return 'Đang xử lý';
  }

  getCommentStatusClass(comment: DashboardFeaturedComment): string {
    if (comment.draft_order_status === 'CONFIRMED' || comment.reply_status === 'REPLIED') {
      return 'pill-green';
    }
    if (comment.reply_status === 'DRAFT_GENERATED' || comment.draft_order_id) {
      return 'pill-blue';
    }
    if (comment.reply_status === 'FAILED') {
      return 'pill-rose';
    }
    if (comment.reply_status === 'SKIPPED') {
      return 'pill-slate';
    }
    return 'pill-amber';
  }

  getOrderStatusLabel(status: string): string {
    switch (status) {
      case 'CONFIRMED':
        return 'Đã chốt đơn';
      case 'PENDING_REVIEW':
        return 'Chờ duyệt';
      case 'RETURN_REQUESTED':
        return 'Yêu cầu trả/đổi';
      case 'RETURNED':
        return 'Đã trả hàng';
      case 'REJECTED':
        return 'Từ chối';
      case 'CANCELLED':
        return 'Đã hủy';
      default:
        return status || 'Chờ duyệt';
    }
  }

  getOrderStatusClass(status: string): string {
    switch (status) {
      case 'CONFIRMED':
        return 'pill-green';
      case 'PENDING_REVIEW':
      case 'RETURN_REQUESTED':
        return 'pill-amber';
      case 'RETURNED':
      case 'REJECTED':
        return 'pill-rose';
      case 'CANCELLED':
        return 'pill-slate';
      default:
        return 'pill-blue';
    }
  }

  getIntentLabel(intent: string): string {
    switch (intent) {
      case 'ORDER_INTENT':
        return 'Muốn đặt hàng';
      case 'PRODUCT_INQUIRY':
        return 'Hỏi sản phẩm';
      case 'CANCEL_INTENT':
        return 'Muốn hủy đơn';
      case 'RETURN_INTENT':
        return 'Yêu cầu trả hàng';
      case 'EXCHANGE_INTENT':
        return 'Đổi sang mẫu khác';
      case 'OUT_OF_CATALOG':
        return 'Ngoài danh mục';
      default:
        return 'Trao đổi';
    }
  }

  private applyDashboardData(data: ReportDashboardResponse): void {
    this.dashboard = data;
    this.brokenProductImages = {};
    this.kpis = this.buildKpiViews(data);
    this.topProducts = data.top_products || [];
    this.featuredComments = data.featured_comments || [];
    this.recentOrders = data.recent_orders || [];
    this.recentPosts = data.recent_posts || [];
    this.buildChartGeometry(data.chart_points || []);
  }

  private buildKpiViews(data: ReportDashboardResponse): DashboardKpiView[] {
    const k = data.kpis;
    const isAllRange = data.range === 'all';
    const prevLabel = data.range === 'today' ? 'hôm qua' : 'kỳ trước';

    const commentTrend = this.formatPercentTrend(
      k.comments_delta_percent,
      prevLabel,
      isAllRange
        ? `${k.total_posts} bài đăng đang theo dõi`
        : `${prevLabel}: ${k.previous_comments.toLocaleString('vi-VN')} bình luận`
    );

    const orderTrend = this.formatPercentTrend(
      k.orders_delta_percent,
      prevLabel,
      `${k.confirmed_orders} chốt · ${k.pending_orders} chờ duyệt`
    );

    const revenueFallback =
      k.pipeline_revenue_vnd > 0
        ? `Chờ duyệt: ${this.formatCurrency(k.pipeline_revenue_vnd)}`
        : `${k.confirmed_orders} đơn đã chốt`;
    const revenueTrend = this.formatPercentTrend(k.revenue_delta_percent, prevLabel, revenueFallback);

    const closeRateTrend = this.formatPercentTrend(
      k.close_rate_delta_points,
      prevLabel,
      `${k.confirmed_orders}/${k.total_orders} đơn đã chốt`,
      true
    );

    return [
      {
        key: 'comments',
        title: 'Tổng bình luận',
        value: k.total_comments.toLocaleString('vi-VN'),
        trendText: commentTrend.text,
        trendDirection: commentTrend.direction,
        iconBg: '#e6f9f1',
        iconColor: '#10b981',
        iconClass: 'fa-solid fa-comment-dots'
      },
      {
        key: 'orders',
        title: 'Đơn hàng tạo',
        value: k.total_orders.toLocaleString('vi-VN'),
        trendText: orderTrend.text,
        trendDirection: orderTrend.direction,
        iconBg: '#e0f2fe',
        iconColor: '#0284c7',
        iconClass: 'fa-solid fa-cart-shopping'
      },
      {
        key: 'revenue',
        title: 'Doanh thu chốt đơn',
        value: this.formatCurrency(k.confirmed_revenue_vnd),
        trendText: revenueTrend.text,
        trendDirection: revenueTrend.direction,
        iconBg: '#fef3c7',
        iconColor: '#d97706',
        iconClass: 'fa-solid fa-sack-dollar'
      },
      {
        key: 'close_rate',
        title: 'Tỷ lệ chốt đơn',
        value: `${k.close_rate_percent.toFixed(1)}%`,
        trendText: closeRateTrend.text,
        trendDirection: closeRateTrend.direction,
        iconBg: '#ede9fe',
        iconColor: '#7c3aed',
        iconClass: 'fa-solid fa-circle-check'
      }
    ];
  }

  private formatPercentTrend(
    delta: number | null,
    prevLabel: string,
    fallbackText: string,
    isPoints = false
  ): { text: string; direction: 'up' | 'down' | 'neutral' } {
    if (delta === null || delta === undefined) {
      return { text: fallbackText, direction: 'neutral' };
    }
    const sign = delta > 0 ? '+' : '';
    const unit = isPoints ? ' điểm %' : '%';
    const direction: 'up' | 'down' | 'neutral' =
      delta > 0 ? 'up' : delta < 0 ? 'down' : 'neutral';
    return {
      text: `${sign}${delta.toFixed(1)}${unit} so với ${prevLabel}`,
      direction
    };
  }

  private buildChartGeometry(points: DashboardChartPoint[]): void {
    if (points.length === 0) {
      this.chartGeometry = [];
      this.yAxisTicks = [];
      return;
    }

    const plotWidth = this.plotRight - this.plotLeft;
    const plotHeight = this.plotBottom - this.plotTop;

    const maxOrder = Math.max(...points.map((p) => p.order_count), 0);
    const yAxisMaxOrders = Math.max(4, Math.ceil(maxOrder / 4) * 4);
    const stepVal = yAxisMaxOrders / 4;

    this.yAxisTicks = [0, 1, 2, 3, 4].map((i) => ({
      value: Math.round(stepVal * i),
      y: this.plotBottom - (i / 4) * plotHeight
    }));

    const maxRev = Math.max(...points.map((p) => p.revenue_millions), 0);
    const yAxisMaxRev = maxRev > 0 ? maxRev * 1.25 : 1;

    const n = points.length;
    const slotWidth = plotWidth / n;
    const barWidth = Math.min(44, Math.max(8, slotWidth * 0.56));
    const labelStep = n > 14 ? Math.ceil(n / 7) : 1;

    let bestHoverIdx = n - 1;
    for (let i = n - 1; i >= 0; i--) {
      if (points[i].order_count > 0 || points[i].revenue_vnd > 0) {
        bestHoverIdx = i;
        break;
      }
    }
    this.hoveredChartIndex = bestHoverIdx;

    this.chartGeometry = points.map((pt, idx) => {
      const cx = this.plotLeft + (idx + 0.5) * slotWidth;
      const barHeight =
        pt.order_count > 0
          ? Math.max(10, (pt.order_count / yAxisMaxOrders) * plotHeight)
          : 4;
      const barY = this.plotBottom - barHeight;
      const lineY =
        pt.revenue_millions > 0
          ? this.plotBottom - Math.max(6, (pt.revenue_millions / yAxisMaxRev) * plotHeight)
          : this.plotBottom - 2;

      return {
        index: idx,
        point: pt,
        cx,
        barX: cx - barWidth / 2,
        barY,
        barHeight,
        lineY,
        slotX: this.plotLeft + idx * slotWidth,
        slotWidth,
        showLabel: idx === 0 || idx === n - 1 || idx % labelStep === 0
      };
    });
  }

  private buildDefaultKpis(): DashboardKpiView[] {
    return [
      {
        key: 'comments',
        title: 'Tổng bình luận',
        value: '0',
        trendText: 'Đang đồng bộ...',
        trendDirection: 'neutral',
        iconBg: '#e6f9f1',
        iconColor: '#10b981',
        iconClass: 'fa-solid fa-comment-dots'
      },
      {
        key: 'orders',
        title: 'Đơn hàng tạo',
        value: '0',
        trendText: 'Đang đồng bộ...',
        trendDirection: 'neutral',
        iconBg: '#e0f2fe',
        iconColor: '#0284c7',
        iconClass: 'fa-solid fa-cart-shopping'
      },
      {
        key: 'revenue',
        title: 'Doanh thu chốt đơn',
        value: '0đ',
        trendText: 'Đang đồng bộ...',
        trendDirection: 'neutral',
        iconBg: '#fef3c7',
        iconColor: '#d97706',
        iconClass: 'fa-solid fa-sack-dollar'
      },
      {
        key: 'close_rate',
        title: 'Tỷ lệ chốt đơn',
        value: '0.0%',
        trendText: 'Đang đồng bộ...',
        trendDirection: 'neutral',
        iconBg: '#ede9fe',
        iconColor: '#7c3aed',
        iconClass: 'fa-solid fa-circle-check'
      }
    ];
  }

  private filterSections(permissions: string[]): SidebarNavSection[] {
    return this.allSections
      .map((section) => ({
        ...section,
        items: section.items.filter(
          (item) =>
            !item.requiredPermissions?.length ||
            item.requiredPermissions.some((permission) => permissions.includes(permission))
        )
      }))
      .filter((section) => section.items.length > 0);
  }
}
