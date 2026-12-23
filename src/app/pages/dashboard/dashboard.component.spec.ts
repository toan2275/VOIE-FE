import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { BehaviorSubject, of } from 'rxjs';
import { ReportDashboardResponse } from '../../dto/response/Report/ReportResponse';
import { AuthService } from '../../service/AuthService/auth-service.service';
import { DraftOrderService } from '../../service/DraftOrderService/draft-order.service';
import { HealthService } from '../../service/HealthService/health.service';
import { ReportService } from '../../service/ReportService/report.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  let reportServiceSpy: jasmine.SpyObj<ReportService>;
  let draftOrderServiceSpy: jasmine.SpyObj<DraftOrderService>;

  const mockDashboard: ReportDashboardResponse = {
    range: '7d',
    range_label: '7 ngày qua',
    generated_at: '2026-12-22T15:00:00',
    kpis: {
      total_comments: 25,
      previous_comments: 20,
      comments_delta_percent: 25.0,
      total_orders: 10,
      previous_orders: 8,
      orders_delta_percent: 25.0,
      confirmed_orders: 6,
      pending_orders: 3,
      rejected_or_cancelled_orders: 1,
      comment_orders: 4,
      confirmed_revenue_vnd: 2450000,
      previous_confirmed_revenue_vnd: 2000000,
      revenue_delta_percent: 22.5,
      pipeline_revenue_vnd: 900000,
      close_rate_percent: 60.0,
      close_rate_delta_points: 10.0,
      total_posts: 3,
      active_conversations: 2
    },
    chart_points: [
      { bucket_key: '2026-12-21', date_label: '21/12', order_count: 4, confirmed_order_count: 2, revenue_vnd: 800000, revenue_millions: 0.8 },
      { bucket_key: '2026-12-22', date_label: '22/12', order_count: 6, confirmed_order_count: 4, revenue_vnd: 1650000, revenue_millions: 1.65 }
    ],
    top_products: [
      {
        rank: 1,
        sku: 'AT-01',
        product_name: 'Áo thun VOIE Cotton 100%',
        category_code: 'AT',
        image_url: null,
        sold_quantity: 5,
        pending_quantity: 2,
        revenue_vnd: 795000,
        share_percent: 62.5
      }
    ],
    featured_comments: [
      {
        id: 'c-1',
        sale_post_id: 'p-1',
        post_code: 'POST-01',
        post_title: 'Áo thun',
        author_name: 'Nguyễn Văn A',
        comment_text: 'Cho mình 2 áo đen size L nhé',
        intent: 'ORDER_INTENT',
        reply_status: 'REPLIED',
        draft_order_id: 'o-1',
        draft_order_code: 'ORD-01',
        draft_order_status: 'CONFIRMED',
        created_at: '2026-12-22T14:00:00'
      }
    ],
    recent_orders: [
      {
        id: 'o-2',
        order_code: 'PD1025',
        customer_name: 'Trần Thị B',
        phone: '0912345678',
        product_summary: 'Áo thun (Đen, L) x2',
        item_count: 1,
        total_amount_vnd: 318000,
        status: 'PENDING_REVIEW',
        extraction_engine: 'M3_hybrid_ner_norm',
        created_at: '2026-12-22T14:30:00'
      }
    ],
    recent_posts: []
  };

  beforeEach(async () => {
    const authState$ = new BehaviorSubject({
      username: 'admin',
      roles: ['ADMIN'],
      permissions: ['PERM_ORDER_READ', 'PERM_ORDER_REVIEW', 'PERM_POST_READ']
    });

    reportServiceSpy = jasmine.createSpyObj('ReportService', ['getDashboard']);
    reportServiceSpy.getDashboard.and.returnValue(
      of({
        success: true,
        error_code: null,
        message: 'OK',
        data: mockDashboard,
        field_errors: null,
        timestamp: '2026-12-22T15:00:00'
      })
    );

    draftOrderServiceSpy = jasmine.createSpyObj('DraftOrderService', ['reviewOrder']);
    draftOrderServiceSpy.reviewOrder.and.returnValue(
      of({
        success: true,
        error_code: null,
        message: 'OK',
        data: {} as any,
        field_errors: null,
        timestamp: '2026-12-22T15:00:00'
      })
    );

    const healthServiceSpy = jasmine.createSpyObj('HealthService', ['getHealth']);
    healthServiceSpy.getHealth.and.returnValue(
      of({
        success: true,
        error_code: null,
        message: 'UP',
        data: { status: 'UP', products_count: 5 } as any,
        field_errors: null,
        timestamp: '2026-12-22T15:00:00'
      })
    );

    const apiErrorSpy = jasmine.createSpyObj('ApiErrorService', ['normalize']);
    apiErrorSpy.normalize.and.returnValue({ title: 'Lỗi', message: 'Lỗi', fieldErrors: [] });

    const toastrSpy = jasmine.createSpyObj('ToastrService', ['success', 'error']);

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      declarations: [DashboardComponent],
      providers: [
        { provide: AuthService, useValue: { authState$: authState$.asObservable() } },
        { provide: ReportService, useValue: reportServiceSpy },
        { provide: DraftOrderService, useValue: draftOrderServiceSpy },
        { provide: HealthService, useValue: healthServiceSpy },
        { provide: ApiErrorService, useValue: apiErrorSpy },
        { provide: ToastrService, useValue: toastrSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load real dashboard metrics from ReportService', () => {
    expect(component).toBeTruthy();
    expect(reportServiceSpy.getDashboard).toHaveBeenCalledWith('7d');
    expect(component.kpis[0].value).toBe('25');
    expect(component.kpis[1].value).toBe('10');
    expect(component.kpis[3].value).toBe('60.0%');
    expect(component.chartGeometry.length).toBe(2);
    expect(component.topProducts.length).toBe(1);
    expect(component.recentOrders.length).toBe(1);
  });

  it('should request updated dashboard data when changing range', () => {
    component.selectRange('30d');
    expect(reportServiceSpy.getDashboard).toHaveBeenCalledWith('30d');
  });

  it('should submit CONFIRMED status when approving a pending order', () => {
    const pendingOrder = component.recentOrders[0];
    component.approveOrder(pendingOrder);
    expect(draftOrderServiceSpy.reviewOrder).toHaveBeenCalledWith('o-2', {
      status: 'CONFIRMED',
      note: 'Duyệt nhanh từ Dashboard Pancake'
    });
  });
});
