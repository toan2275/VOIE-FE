import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, catchError, forkJoin, of, switchMap, takeUntil } from 'rxjs';
import { HealthResponse } from '../../dto/response/Health/HealthResponse';
import { SIDEBAR_NAV_SECTIONS, SidebarNavSection } from '../../helper/constraint/sidebar-nav';
import { AuthService } from '../../service/AuthService/auth-service.service';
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

  // Dữ liệu hiển thị (mặc định có sẵn số liệu mẫu, tự động ghi đè bằng dữ liệu thật từ API)
  kpis: KpiCard[] = [
    {
      title: 'Tổng bình luận',
      value: '1.248',
      trend: '+12.5% so với tuần trước',
      iconBg: '#e6f7f1',
      iconColor: '#10b981',
      iconClass: 'fa-solid fa-comment-dots'
    },
    {
      title: 'Đơn hàng từ bình luận',
      value: '342',
      trend: '+18.7%',
      iconBg: '#e0f2fe',
      iconColor: '#0284c7',
      iconClass: 'fa-solid fa-cart-shopping'
    },
    {
      title: 'Doanh thu từ Pancake',
      value: '48.720.000đ',
      trend: '+20.1%',
      iconBg: '#fef3c7',
      iconColor: '#d97706',
      iconClass: 'fa-solid fa-sack-dollar'
    },
    {
      title: 'Tỷ lệ chốt đơn',
      value: '27.4%',
      trend: '+2.3%',
      iconBg: '#ede9fe',
      iconColor: '#7c3aed',
      iconClass: 'fa-solid fa-circle-check'
    }
  ];

  chartData: ChartPoint[] = [
    { date: '03/12', orders: 145, revenue: 19.5 },
    { date: '04/12', orders: 158, revenue: 21.0 },
    { date: '05/12', orders: 185, revenue: 24.2 },
    { date: '06/12', orders: 188, revenue: 23.8 },
    { date: '07/12', orders: 215, revenue: 27.5 },
    { date: '08/12', orders: 210, revenue: 25.4 },
    { date: '09/12', orders: 255, revenue: 28.0 }
  ];

  hoveredChartPoint: ChartPoint = this.chartData[this.chartData.length - 1];

  topProducts: TopProduct[] = [
    { rank: 1, name: 'Áo thun VOIE Cotton 100%', sold: 124, percent: '32.3%', color: '#1f2937' },
    { rank: 2, name: 'Áo hoodie VOIE Basic', sold: 97, percent: '25.2%', color: '#4b5563' },
    { rank: 3, name: 'Áo polo VOIE Premium', sold: 75, percent: '19.5%', color: '#374151' }
  ];

  recentComments: CommentItem[] = [
    { id: '1', postId: '', initial: 'N', avatarBg: '#60a5fa', customer: 'Nguyễn Văn A', content: 'Cho mình 2 áo đen size L nhé', status: 'Đã xử lý' },
    { id: '2', postId: '', initial: 'T', avatarBg: '#38bdf8', customer: 'Trần Thị B', content: 'Còn size M không ạ?', status: 'Đang xử lý' },
    { id: '3', postId: '', initial: 'L', avatarBg: '#3b82f6', customer: 'Lê Minh C', content: 'Giá bao nhiêu 1 cái ạ?', status: 'Đã xử lý' },
    { id: '4', postId: '', initial: 'H', avatarBg: '#818cf8', customer: 'Hoàng Văn D', content: 'Ship Hà Nội trong bao lâu?', status: 'Đã xử lý' }
  ];

  recentOrders: OrderItem[] = [
    { id: '1025', code: '#PD1025', customer: 'Nguyễn Văn A', product: 'Áo thun đen x2', total: '298.000đ', status: 'Chờ duyệt' },
    { id: '1024', code: '#PD1024', customer: 'Trần Thị B', product: 'Hoodie x1', total: '359.000đ', status: 'Đã giao' },
    { id: '1023', code: '#PD1023', customer: 'Lê Minh C', product: 'Polo trắng x1', total: '399.000đ', status: 'Đang giao' },
    { id: '1022', code: '#PD1022', customer: 'Hoàng Văn D', product: 'Áo thun xanh x2', total: '598.000đ', status: 'Hoàn thành' }
  ];

  constructor(
    private authService: AuthService,
    private healthService: HealthService,
    private reportService: ReportService,
    private draftOrderService: DraftOrderService,
    private salePostService: SalePostService,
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

  /**
   * Kết nối trực tiếp 3 Service thật của VOIE-FE:
   * 1. reportService.getSummary() -> Lấy chỉ số báo cáo tổng quan
   * 2. draftOrderService.getOrders('', 0, 50) -> Lấy danh sách đơn hàng gần đây + tính Top sản phẩm bán chạy
   * 3. salePostService.getPosts(...) -> Lấy danh sách bài đăng & bình luận khách hàng mới nhất
   */
  loadDashboardData(): void {
    this.dataLoading = true;

    forkJoin({
      summaryRes: this.reportService.getSummary().pipe(catchError(() => of(null))),
      ordersRes: this.draftOrderService.getOrders('', 0, 50).pipe(catchError(() => of(null))),
      postsRes: this.salePostService.getPosts('', '', 0, 5).pipe(
        switchMap((postPage) => {
          const posts = postPage?.data?.content || [];
          if (posts.length === 0) {
            return of({ posts: [], comments: [] });
          }
          // Lấy bình luận mới nhất của tối đa 3 bài đăng gần nhất
          const commentCalls = posts.slice(0, 3).map((p: any) =>
            this.salePostService.getComments(p.id, '', '', 0, 10).pipe(catchError(() => of(null)))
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
      .subscribe(({ summaryRes, ordersRes, postsRes }) => {
        this.dataLoading = false;

        const ordersList: any[] = ordersRes?.data?.content || [];
        const totalOrdersElements: number = ordersRes?.data?.total_elements ?? ordersList.length;
        const commentsList: any[] = postsRes?.comments || [];
        const postsList: any[] = postsRes?.posts || [];
        const summary: any = summaryRes?.data || null;

        // 1. Đổ dữ liệu Đơn hàng thật + Tính doanh thu + Xếp hạng Top sản phẩm bán chạy
        if (ordersList.length > 0) {
          this.mapRealOrdersAndProducts(ordersList, totalOrdersElements, commentsList, postsList);
        }

        // 2. Đổ dữ liệu Bình luận khách hàng thật từ SalePostService
        if (commentsList.length > 0) {
          this.mapRealComments(commentsList);
        }

        // 3. Ghi đè các chỉ số KPI chuẩn từ ReportService.getSummary() nếu Backend trả về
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
    posts: any[]
  ): void {
    const productCountMap = new Map<string, number>();
    const dailyMap = new Map<string, { orders: number; revenue: number }>();
    let totalRevenue = 0;

    // Bảng Đơn hàng gần đây (5 đơn mới nhất)
    this.recentOrders = orders.slice(0, 5).map((o: any, idx: number) => {
      const id = String(o.id ?? o.order_id ?? (1025 - idx));
      const shortCode = o.order_code || o.orderCode || o.code || `#PD${id.slice(-4).toUpperCase()}`;
      const customer =
        o.customer_name ||
        o.customerName ||
        o.recipient_name ||
        o.recipientName ||
        o.customer?.full_name ||
        o.customer?.name ||
        'Khách hàng';

      const items: any[] = o.items || o.order_items || o.orderItems || [];
      let productSummary = o.product_summary || o.productSummary || o.product_name || '';

      if (!productSummary && Array.isArray(items) && items.length > 0) {
        productSummary = items
          .map((it: any) => {
            const name = it.product_name || it.productName || it.variant_name || it.name || 'Sản phẩm';
            const qty = it.quantity ?? 1;
            return `${name} x${qty}`;
          })
          .join(', ');
      }
      if (!productSummary) {
        productSummary = o.raw_text || o.note || 'Đơn hàng từ bình luận';
      }

      const amount = Number(
        o.total_amount ?? o.totalAmount ?? o.final_amount ?? o.finalAmount ?? o.total_price ?? 0
      );

      return {
        id,
        code: shortCode,
        customer,
        product: productSummary,
        total: amount > 0 ? `${amount.toLocaleString('vi-VN')}đ` : '0đ',
        status: this.normalizeOrderStatus(o.status),
        raw: o
      };
    });

    // Thống kê toàn bộ danh sách đơn trả về để tính doanh thu, biểu đồ và Top sản phẩm bán chạy
    orders.forEach((o: any) => {
      const amount = Number(
        o.total_amount ?? o.totalAmount ?? o.final_amount ?? o.finalAmount ?? o.total_price ?? 0
      );
      totalRevenue += amount;

      const items: any[] = o.items || o.order_items || o.orderItems || [];
      if (Array.isArray(items) && items.length > 0) {
        items.forEach((it: any) => {
          const pName = it.product_name || it.productName || it.name || it.variant_name || 'Sản phẩm VOIE';
          const qty = Number(it.quantity ?? 1);
          productCountMap.set(pName, (productCountMap.get(pName) || 0) + qty);
        });
      } else {
        const fallbackName = o.product_name || o.productName || 'Sản phẩm VOIE';
        productCountMap.set(fallbackName, (productCountMap.get(fallbackName) || 0) + 1);
      }

      const rawDate = o.created_at || o.createdAt || o.order_date || o.orderDate;
      const dateLabel = this.formatShortDate(rawDate);
      const currDay = dailyMap.get(dateLabel) || { orders: 0, revenue: 0 };
      currDay.orders += 1;
      currDay.revenue += amount / 1_000_000;
      dailyMap.set(dateLabel, currDay);
    });

    // Tính tổng bình luận từ posts hoặc danh sách comments thật
    const postCommentSum = posts.reduce(
      (acc: number, p: any) => acc + Number(p.comment_count ?? p.commentCount ?? p.total_comments ?? 0),
      0
    );
    const totalComments = Math.max(postCommentSum, comments.length, totalOrdersCount);
    const closeRate = totalComments > 0 ? ((totalOrdersCount / totalComments) * 100).toFixed(1) : '0.0';

    this.kpis[0].value = totalComments.toLocaleString('vi-VN');
    this.kpis[1].value = totalOrdersCount.toLocaleString('vi-VN');
    this.kpis[2].value = `${totalRevenue.toLocaleString('vi-VN')}đ`;
    this.kpis[3].value = `${closeRate}%`;

    // Top 3 sản phẩm bán chạy nhất
    if (productCountMap.size > 0) {
      const sorted = Array.from(productCountMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);
      const totalSoldAll = Array.from(productCountMap.values()).reduce((a, b) => a + b, 0) || 1;
      const colors = ['#1f2937', '#4b5563', '#374151'];

      this.topProducts = sorted.map(([name, sold], idx) => ({
        rank: idx + 1,
        name,
        sold,
        percent: `${((sold / totalSoldAll) * 100).toFixed(1)}%`,
        color: colors[idx] || '#374151'
      }));
    }

    // Cập nhật biểu đồ cột & đường theo ngày nếu có dữ liệu ngày thật
    if (dailyMap.size >= 2) {
      this.chartData = Array.from(dailyMap.entries())
        .slice(-7)
        .map(([date, val]) => ({
          date,
          orders: val.orders,
          revenue: Number(val.revenue.toFixed(1))
        }));
      this.hoveredChartPoint = this.chartData[this.chartData.length - 1];
    }
  }

  private mapRealComments(comments: any[]): void {
    const avatarColors = ['#60a5fa', '#38bdf8', '#3b82f6', '#818cf8'];
    this.recentComments = comments.slice(0, 4).map((c: any, idx: number) => {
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
    if (!raw) return '09/12';
    const d = new Date(raw);
    if (isNaN(d.getTime())) return '09/12';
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
    const max = Math.max(...this.chartData.map((d) => d.orders), 10);
    return Math.ceil(max / 10) * 10;
  }

  get maxRevenue(): number {
    const max = Math.max(...this.chartData.map((d) => d.revenue), 5);
    return Math.ceil(max / 5) * 5;
  }

  getLinePoints(): string {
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
    return Math.max((orders / this.maxOrders) * 155, 6);
  }

  /**
   * Bấm nút "Duyệt" trên bảng Đơn hàng gần đây -> gọi draftOrderService.reviewOrder(...) thật
   */
  approveOrder(order: OrderItem): void {
    if (order.status !== 'Chờ duyệt') {
      this.router.navigate(['/draft-orders']);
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
    this.router.navigate([route]);
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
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
