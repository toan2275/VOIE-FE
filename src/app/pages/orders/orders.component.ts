import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { DraftOrderResponse } from '../../dto/response/Order/DraftOrderResponse';
import { OrderStatus } from '../../helper/enums/OrderStatus';
import {
  UiErrorState,
  emptyUiError,
  formatVnd,
  toUiError
} from '../../helper/catalog-utils';
import { AuthService } from '../../service/AuthService/auth-service.service';
import { ConversationInboxService } from '../../service/ConversationService/conversation-inbox.service';
import { DraftOrderService } from '../../service/DraftOrderService/draft-order.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';

@Component({
  selector: 'app-orders',
  templateUrl: './orders.component.html',
  styleUrls: ['./orders.component.css']
})
export class OrdersComponent implements OnInit, OnDestroy {
  readonly formatCurrency = formatVnd;

  loading = false;
  errorState: UiErrorState = emptyUiError();
  orders: DraftOrderResponse[] = [];
  statusFilter: OrderStatus | '' = '';
  page = 0;
  size = 20;
  totalElements = 0;

  canReview = false;

  selectedOrder: DraftOrderResponse | null = null;
  reviewTargetOrder: DraftOrderResponse | null = null;
  reviewTargetStatus: OrderStatus = 'CONFIRMED';
  reviewNote = '';
  reviewSubmitting = false;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private draftOrderService: DraftOrderService,
    private authService: AuthService,
    private conversationInboxService: ConversationInboxService,
    private apiError: ApiErrorService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.authService.authState$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.canReview = this.authService.hasAnyPermission(['PERM_ORDER_REVIEW']);
      });
    this.loadOrders();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadOrders(): void {
    this.loading = true;
    this.errorState = emptyUiError();

    this.draftOrderService
      .getOrders(this.statusFilter, this.page, this.size)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.loading = false;
          this.orders = res.data?.content || [];
          this.totalElements = res.data?.total_elements || 0;
        },
        error: (err) => {
          this.loading = false;
          this.errorState = toUiError(
            this.apiError.normalize(err, 'Không tải được danh sách đơn hàng nháp')
          );
        }
      });
  }

  onStatusFilterChange(status: OrderStatus | ''): void {
    this.statusFilter = status;
    this.page = 0;
    this.loadOrders();
  }

  viewDetail(order: DraftOrderResponse): void {
    this.selectedOrder = order;
  }

  closeDetail(): void {
    this.selectedOrder = null;
  }

  openReviewModal(order: DraftOrderResponse, targetStatus: OrderStatus): void {
    this.reviewTargetOrder = order;
    this.reviewTargetStatus = targetStatus;
    this.reviewNote = '';
  }

  closeReviewModal(): void {
    this.reviewTargetOrder = null;
  }

  submitReview(): void {
    if (!this.reviewTargetOrder) {
      return;
    }
    this.reviewSubmitting = true;
    const orderId = this.reviewTargetOrder.id;

    this.draftOrderService
      .reviewOrder(orderId, {
        status: this.reviewTargetStatus,
        note: this.reviewNote.trim() || undefined
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.reviewSubmitting = false;
          this.reviewTargetOrder = null;
          const updated = res.data;
          if (updated) {
            this.orders = this.orders.map((o) => (o.id === updated.id ? updated : o));
            if (this.selectedOrder?.id === updated.id) {
              this.selectedOrder = updated;
            }
          }
          this.conversationInboxService.notifyConversationUpdated('*');
          this.toastr.success(`Đã cập nhật trạng thái đơn hàng sang ${this.getStatusLabel(this.reviewTargetStatus)}.`);
        },
        error: (err) => {
          this.reviewSubmitting = false;
          this.toastr.error(this.apiError.normalize(err, 'Không cập nhật được trạng thái đơn hàng').message);
        }
      });
  }

  getStatusBadgeClass(status: OrderStatus): string {
    switch (status) {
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

  getStatusLabel(status: OrderStatus): string {
    switch (status) {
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
}
