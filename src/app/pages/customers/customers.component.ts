import { Component } from '@angular/core';
import { CustomerService } from '../../service/CustomerService/customer.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-customers',
  templateUrl: './customers.component.html'
})
export class CustomersComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'GET', path: '/api/v1/customers', purpose: 'Tìm kiếm & phân trang hồ sơ khách hàng theo SĐT/tên', permission: 'PERM_ORDER_READ' },
    { method: 'POST', path: '/api/v1/customers', purpose: 'Tạo hoặc cập nhật khách hàng & địa chỉ giao mặc định', permission: 'PERM_ORDER_CREATE' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Nhận diện khách quen theo SĐT', description: 'Tự động tra cứu lịch sử đơn nháp và địa chỉ giao gần nhất khi nhân viên trích xuất.', phase: 'Skeleton' },
    { title: 'Phân hạng & Ghi chú CSKH', description: 'Lưu tier (STANDARD, VIP, RISK), tổng số đơn và lưu ý riêng khi giao COD.', phase: 'Skeleton' }
  ];

  constructor(
    private customerService: CustomerService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.customerService.getCustomers('', 0, 10).subscribe({
      next: (res) => {
        this.pingLoading = false;
        const count = res.data?.total_elements ?? 0;
        this.pingResult = `Kết nối GET /api/v1/customers (skeleton) thành công — ${count} khách hàng.`;
      },
      error: (err) => {
        this.pingLoading = false;
        this.pingResult = this.apiError.normalize(err, 'Không truy cập được /api/v1/customers').message;
      }
    });
  }
}
