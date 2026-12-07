import { Component } from '@angular/core';
import { DraftOrderService } from '../../service/DraftOrderService/draft-order.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-orders',
  templateUrl: './orders.component.html'
})
export class OrdersComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'GET', path: '/api/v1/orders', purpose: 'Danh sách đơn hàng nháp phân trang (lọc status)', permission: 'PERM_ORDER_READ' },
    { method: 'GET', path: '/api/v1/orders/{id}', purpose: 'Chi tiết đơn hàng nháp, items & evidence spans', permission: 'PERM_ORDER_READ' },
    { method: 'POST', path: '/api/v1/orders', purpose: 'Tạo đơn hàng nháp từ kết quả trích xuất', permission: 'PERM_ORDER_CREATE' },
    { method: 'PATCH', path: '/api/v1/orders/{id}/review', purpose: 'Xác nhận (CONFIRMED) hoặc từ chối (REJECTED) HITL', permission: 'PERM_ORDER_REVIEW' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Hàng đợi duyệt đơn HITL', description: 'Lọc theo PENDING_REVIEW, CONFIRMED, REJECTED và xem câu gốc + evidence spans.', phase: 'Skeleton' },
    { title: 'Cập nhật & Xuất phiếu đơn', description: 'Chỉnh sửa SĐT, địa chỉ, SKU, số lượng trước khi xác nhận giao vận.', phase: 'Skeleton' }
  ];

  constructor(
    private draftOrderService: DraftOrderService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.draftOrderService.getOrders('', 0, 10).subscribe({
      next: (res) => {
        this.pingLoading = false;
        const count = res.data?.total_elements ?? 0;
        this.pingResult = `GET /api/v1/orders (skeleton) OK — ${count} đơn hàng nháp.`;
      },
      error: (err) => {
        this.pingLoading = false;
        this.pingResult = this.apiError.normalize(err, 'Không truy cập được /api/v1/orders').message;
      }
    });
  }
}
