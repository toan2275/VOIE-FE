import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, catchError, forkJoin, of, switchMap, takeUntil } from 'rxjs';
import { HealthResponse } from '../../dto/response/Health/HealthResponse';
import { SIDEBAR_NAV_SECTIONS, SidebarNavSection } from '../../helper/constraint/sidebar-nav';
import { AuthService } from '../../service/AuthService/auth-service.service';
import { CatalogService } from '../../service/CatalogService/catalog.service';
import { DraftOrderService } from '../../service/DraftOrderService/draft-order.service';
import { HealthService } from '../../service/HealthService/health.service';
import { ReportService } from '../../service/ReportService/report.service';
import { SalePostService } from '../../service/SalePostService/sale-post.service';

export interface KpiCard {
  title: string;
  value: string;
  trend: string;
  iconBg: string;
  iconColor: string;
  iconClass: string;
}

export interface ChartPoint {
  date: string;
  orders: number;
  revenue: number; // triệu VNĐ
}

export interface TopProduct {
  rank: number;
  name: string;
  sold: number;
  percent: string;
  color: string;
}

export interface CommentItem {
  id: string;
  postId: string;
  initial: string;
  avatarBg: string;
  customer: string;
  content: string;
  status: 'Đã xử lý' | 'Đang xử lý';
  raw?: any;
}

export interface OrderItem {
  id: string;
  code: string;
  customer: string;
  product: string;
  total: string;
  status: 'Chờ duyệt' | 'Đã giao' | 'Đang giao' | 'Hoàn thành';
  raw?: any;
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, OnDestroy {
  username = '';
  roles: string[] = [];
  permissions: string[] = [];

  healthLoading = true;
  healthError = false;
  healthData: HealthResponse | null = null;
  dataLoading = false;

  visibleNavSections: SidebarNavSection[] = [];
  private readonly allSections: SidebarNavSection[] = SIDEBAR_NAV_SECTIONS.filter(
    (sec) => sec.title !== 'Tài khoản'
  );
  private destroy$ = new Subject<void>();

  activeTab: 'posts' | 'comments' | 'pancake' = 'pancake';
  selectedRange: '7d' | '30d' | 'today' = '7d';
  rangeDropdownOpen = false;

  kpis: KpiCard[] = [
    {
      title: 'Tổng bình luận',
      value: '0',
      trend: 'Đồng bộ từ Bài đăng & Pancake',
      iconBg: '#e6f7f1',
      iconColor: '#10b981',
      iconClass: 'fa-solid fa-comment-dots'
    },
    {
      title: 'Đơn hàng từ bình luận',
      value: '0',
      trend: 'Trích xuất tự động M3',
      iconBg: '#e0f2fe',
      iconColor: '#0284c7',
      iconClass: 'fa-solid fa-cart-shopping'
    },
    {
      title: 'Doanh thu từ Pancake',
      value: '0đ',
      trend: 'Tổng giá trị đơn nháp',
      iconBg: '#fef3c7',
      iconColor: '#d97706',
      iconClass: 'fa-solid fa-sack-dollar'
    },
    {
      title: 'Tỷ lệ chốt đơn',
      value: '0.0%',
      trend: 'Đơn hàng / Bình luận',
      iconBg: '#ede9fe',
      iconColor: '#7c3aed',
      iconClass: 'fa-solid fa-circle-check'
    }
  ];

  chartData: ChartPoint[] = [];
  hoveredChartPoint: ChartPoint = { date: '--/--', orders: 0, revenue: 0 };

  topProducts: TopProduct[] = [];
  recentComments: CommentItem[] = [];
  recentOrders: OrderItem[] = [];

  constructor(
    private authService: AuthService,
    private healthService: HealthService,
    private reportService: ReportService,
    private draftOrderService: DraftOrderService,
    private salePostService: SalePostService,
    private catalogService: CatalogService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.authService.authState$
      .pipe(takeUntil(this.destroy$))
      .subscribe((state) => {
        this.username = state.username || 'admin';
        this.roles = state.roles || [];
        this.permissions = state.permissions || [];
        this.visibleNavSections = this.filterSections(this.permissions);
      });

    this.loadHealth();
    this.loadDashboardData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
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

  loadDashboardData(): void {
    this.dataLoading = true;

    forkJoin({
      summaryRes: this.reportService.getSummary().pipe(catchError(() => of(null))),
      ordersRes: this.draftOrderService.getOrders('', 0, 100).pipe(catchError(() => of(null))),
      catalogRes: this.catalogService.getOverview().pipe(catchError(() => of(null))),
      postsRes: this.salePostService.getPosts('', '', 0, 10).pipe(
        switchMap((postPage) => {
          const posts = postPage?.data?.content || [];
          if (posts.length === 0) {
            return of({ posts: [], comments: [] });
          }
          const commentCalls = posts.slice(0, 5).map((p: any) =>
            this.salePostService.getComments(p.id, '', '', 0, 20).pipe(catchError(() => of(null)))
          );
          return forkJoin(commentCalls).pipe(
            switchMap((commentPages) => {
              const allComments: any[] = [];
              commentPages.forEach((cp: any, idx: number) => {
                const list = cp?.data?.content || [];
                list.forEach((c: any) => allComments.push({ ...c, _postId: posts[idx]?.id || '' }));
              });
              return of({ posts, comments: allComments });
            })
          );
        }),
        catchError(() => of({ posts: [], comments: [] }))
      )
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe(({ summaryRes, ordersRes, catalogRes, postsRes }) => {
        this.dataLoading = false;

        const ordersList: any[] = ordersRes?.data?.content || [];
        const totalOrdersElements: number = ordersRes?.data?.total_elements ?? ordersList.length;
        const catalogData: any = catalogRes?.data;
        const catalogList: any[] = Array.isArray(catalogData)
          ? catalogData
          : catalogData?.products || catalogData?.content || [];
        const commentsList: any[] = postsRes?.comments || [];
        const postsList: any[] = postsRes?.posts || [];
        const summary: any = summaryRes?.data || null;

        this.mapRealOrdersAndProducts(ordersList, totalOrdersElements, commentsList, postsList, catalogList);
        this.mapRealComments(commentsList);

        if (summary) {
          const totalComments =
            summary.total_comments ?? summary.totalComments ?? summary.comments_count ?? summary.commentsCount;
          const totalOrders =
            summary.total_orders ?? summary.totalOrders ?? summary.orders_count ?? summary.ordersCount;
          const totalRevenue =
            summary.total_revenue ?? summary.totalRevenue ?? summary.revenue;
          const conversionRate =
            summary.conversion_rate ?? summary.conversionRate ?? summary.close_rate;

          if (totalComments != null) {
            this.kpis[0].value = Number(totalComments).toLocaleString('vi-VN');
          }
          if (totalOrders != null) {
            this.kpis[1].value = Number(totalOrders).toLocaleString('vi-VN');
          }
          if (totalRevenue != null) {
            this.kpis[2].value = `${Number(totalRevenue).toLocaleString('vi-VN')}đ`;
          }
          if (conversionRate != null) {
            this.kpis[3].value = `${Number(conversionRate).toFixed(1)}%`;
          }
        }
      });
  }

  private mapRealOrdersAndProducts(
    orders: any[],
    totalOrdersCount: number,
    comments: any[],
    posts: any[],
    catalogList: any[] = []
  ): void {
    const productCountMap = new Map<string, number>();
    const dailyMap = new Map<string, { orders: number; revenue: number }>();
    let totalRevenue = 0;

    // Tạo bảng tra: SKU -> Tên sản phẩm thật từ Catalog
    const skuNameMap = new Map<string, string>();
    if (Array.isArray(catalogList)) {
      catalogList.forEach((p: any) => {
        const sku = String(p.sku || p.product_code || p.code || '').trim().toUpperCase();
        const name = String(p.name || p.product_name || p.title || '').trim();
        if (sku && name) {
          skuNameMap.set(sku, name);
        }
      });
    }

    // Hàm phụ lấy tiền của 1 đơn hàng chuẩn theo JSON Backend (total_amount_vnd)
    const getOrderAmount = (o: any): number => {
      if (o.total_amount_vnd != null) return Number(o.total_amount_vnd);
      if (o.total_amount != null) return Number(o.total_amount);
      if (o.totalAmount != null) return Number(o.totalAmount);
      const items: any[] = o.items || [];
      return items.reduce((sum, it) => {
        const price = Number(it.unit_price_vnd ?? it.unit_price ?? 0);
        const qty = Number(it.quantity || 1);
        return sum + price * qty;
      }, 0);
    };

    // Hàm phụ lấy tên sản phẩm ưu tiên tra theo SKU từ Catalog
    const getProductName = (it: any): string => {
      const sku = String(it.sku || '').trim().toUpperCase();
      const catalogName = sku ? skuNameMap.get(sku) : '';
      if (catalogName) {
        return `${catalogName} (${sku})`;
      }

      const rawName = String(
        it.raw_product_text ||
        it.product_name ||
        it.productName ||
        it.variant_name ||
        it.name ||
        ''
      ).trim();

      if (rawName && sku && !rawName.toUpperCase().includes(sku)) {
        return `${rawName} (${sku})`;
      }
      return rawName || sku || 'Áo VOIE';
    };

    // 1. Bảng Đơn hàng gần đây
    this.recentOrders = orders.slice(0, 6).map((o: any, idx: number) => {
      const id = String(o.id ?? idx + 1);
      const shortCode = o.order_code || `#PD${id.slice(-4).toUpperCase()}`;
      const customer = o.customer_name || 'Khách hàng';

      const items: any[] = o.items || [];
      let productSummary = '';
      if (items.length > 0) {
        productSummary = items
          .map((it: any) => {
            const name = getProductName(it);
            const qty = Number(it.quantity || 1);
            const attrs = [it.color, it.size].filter(Boolean).join(', ');
            return attrs ? `${name} (${attrs}) x${qty}` : `${name} x${qty}`;
          })
          .join('; ');
      } else {
        productSummary = o.raw_message || o.order_note || 'Đơn hàng từ bình luận';
      }

      const amount = getOrderAmount(o);

      return {
        id,
        code: shortCode,
        customer,
        product: productSummary,
        total: amount > 0 ? `${amount.toLocaleString('vi-VN')}đ` : 'Chờ báo giá',
        status: this.normalizeOrderStatus(o.status),
        raw: o
      };
    });

    // 2. Gom doanh thu, Top sản phẩm bán chạy và biểu đồ theo ngày
    orders.forEach((o: any) => {
      const amount = getOrderAmount(o);
      totalRevenue += amount;

      const items: any[] = o.items || [];
      if (items.length > 0) {
        items.forEach((it: any) => {
          const pName = getProductName(it);
          const qty = Number(it.quantity || 1);
          productCountMap.set(pName, (productCountMap.get(pName) || 0) + qty);
        });
      } else {
        const fallbackName = o.raw_message || 'Đơn hàng VOIE';
        productCountMap.set(fallbackName, (productCountMap.get(fallbackName) || 0) + 1);
      }

      const dateLabel = this.formatShortDate(o.created_at);
      const currDay = dailyMap.get(dateLabel) || { orders: 0, revenue: 0 };
      currDay.orders += 1;
      currDay.revenue += amount / 1_000_000;
      dailyMap.set(dateLabel, currDay);
    });

    const postCommentSum = posts.reduce(
      (acc: number, p: any) => acc + Number(p.comment_count ?? p.commentCount ?? p.total_comments ?? 0),
      0
    );
    const totalComments = Math.max(postCommentSum, comments.length);
    const closeRate = totalComments > 0 ? ((totalOrdersCount / totalComments) * 100).toFixed(1) : '0.0';

    this.kpis[0].value = totalComments.toLocaleString('vi-VN');
    this.kpis[1].value = totalOrdersCount.toLocaleString('vi-VN');
    this.kpis[2].value = `${totalRevenue.toLocaleString('vi-VN')}đ`;
    this.kpis[3].value = `${closeRate}%`;

    // Top 3 sản phẩm bán chạy
    const sortedProducts = Array.from(productCountMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
    const totalSoldAll = Array.from(productCountMap.values()).reduce((a, b) => a + b, 0) || 1;
    const colors = ['#1f2937', '#4b5563', '#374151'];

    this.topProducts = sortedProducts.map(([name, sold], idx) => ({
      rank: idx + 1,
      name,
      sold,
      percent: `${((sold / totalSoldAll) * 100).toFixed(1)}%`,
      color: colors[idx] || '#374151'
    }));

    if (dailyMap.size > 0) {
      this.chartData = Array.from(dailyMap.entries())
        .slice(-7)
        .map(([date, val]) => ({
          date,
          orders: val.orders,
          revenue: Number(val.revenue.toFixed(2))
        }));
      this.hoveredChartPoint = this.chartData[this.chartData.length - 1];
    } else {
      this.chartData = [];
      this.hoveredChartPoint = { date: '--/--', orders: 0, revenue: 0 };
    }
  }

  private mapRealComments(comments: any[]): void {
    const avatarColors = ['#60a5fa', '#38bdf8', '#3b82f6', '#818cf8'];
    this.recentComments = comments.slice(0, 5).map((c: any, idx: number) => {
      const customer =
        c.commenter_name || c.commenterName || c.customer_name || c.customerName || `Khách hàng #${idx + 1}`;
      const content = c.content || c.comment_text || c.commentText || c.message || 'Quan tâm sản phẩm';
      const replyStatus = String(c.reply_status || c.replyStatus || c.status || '').toUpperCase();
      const isDone =
        Boolean(c.draft_order_id || c.draftOrderId) ||
        ['APPROVED', 'SENT', 'REPLIED', 'PROCESSED', 'CONVERTED'].includes(replyStatus);

      return {
        id: String(c.id ?? idx),
        postId: String(c._postId || c.post_id || c.postId || ''),
        initial: customer.trim().charAt(0).toUpperCase() || 'K',
        avatarBg: avatarColors[idx % avatarColors.length],
        customer,
        content,
        status: isDone ? 'Đã xử lý' : 'Đang xử lý',
        raw: c
      };
    });
  }

  private normalizeOrderStatus(status: any): 'Chờ duyệt' | 'Đã giao' | 'Đang giao' | 'Hoàn thành' {
    const s = String(status || '').toUpperCase();
    if (s === 'APPROVED' || s === 'CONFIRMED' || s === 'SHIPPING') return 'Đang giao';
    if (s === 'DELIVERED') return 'Đã giao';
    if (s === 'COMPLETED' || s === 'DONE') return 'Hoàn thành';
    return 'Chờ duyệt';
  }

  private formatShortDate(raw: any): string {
    if (!raw) return 'Hôm nay';
    const d = new Date(raw);
    if (isNaN(d.getTime())) return 'Hôm nay';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}`;
  }

  get selectedRangeLabel(): string {
    if (this.selectedRange === 'today') return 'Hôm nay';
    if (this.selectedRange === '30d') return '30 ngày qua';
    return '7 ngày qua';
  }

  changeRange(range: '7d' | '30d' | 'today'): void {
    this.selectedRange = range;
    this.rangeDropdownOpen = false;
    this.loadDashboardData();
  }

  get maxOrders(): number {
    const max = Math.max(...this.chartData.map((d) => d.orders), 3);
    return Math.ceil(max / 3) * 3;
  }

  get maxRevenue(): number {
    const max = Math.max(...this.chartData.map((d) => d.revenue), 1);
    return Math.ceil(max);
  }

  getLinePoints(): string {
    if (this.chartData.length === 0) return '';
    const stepX = this.chartData.length > 1 ? 520 / (this.chartData.length - 1) : 80;
    return this.chartData
      .map((item, idx) => {
        const x = 65 + idx * stepX;
        const y = 190 - (item.revenue / this.maxRevenue) * 155;
        return `${x},${y}`;
      })
      .join(' ');
  }

  getPointCoords(idx: number, revenue: number) {
    const stepX = this.chartData.length > 1 ? 520 / (this.chartData.length - 1) : 80;
    return {
      x: 65 + idx * stepX,
      y: 190 - (revenue / this.maxRevenue) * 155
    };
  }

  getBarX(idx: number): number {
    const stepX = this.chartData.length > 1 ? 520 / (this.chartData.length - 1) : 80;
    return 47 + idx * stepX;
  }

  getBarHeight(orders: number): number {
    return Math.max((orders / this.maxOrders) * 155, 8);
  }

  approveOrder(order: OrderItem): void {
    if (order.status !== 'Chờ duyệt') {
      void this.router.navigate(['/orders']);
      return;
    }

    order.status = 'Đang giao';
    this.draftOrderService
      .reviewOrder(order.id, { action: 'APPROVE' } as any)
      .pipe(
        catchError(() => of(null)),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        this.loadDashboardData();
      });
  }

  goToRoute(route: string): void {
    void this.router.navigate([route]);
  }

  onLogout(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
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
