import { Component } from '@angular/core';
import { CatalogVariantService } from '../../service/CatalogVariantService/catalog-variant.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-catalog-variants',
  templateUrl: './catalog-variants.component.html'
})
export class CatalogVariantsComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'GET', path: '/api/v1/catalog/variants/{sku}', purpose: 'Lấy danh sách biến thể giá & tồn kho theo SKU gốc', permission: 'PERM_CATALOG_READ' },
    { method: 'POST', path: '/api/v1/catalog/variants', purpose: 'Tạo hoặc cập nhật biến thể (SKU × Màu × Size, giá, tồn kho, ảnh)', permission: 'PERM_CATALOG_UPDATE' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Giá bán & Tồn kho theo Biến thể', description: 'Quản lý từng tổ hợp SKU-Màu-Size để tự động tính tiền và kiểm tra còn hàng khi chốt đơn.', phase: 'Skeleton' },
    { title: 'Ảnh mẫu & Quản lý Category/Size', description: 'Mở rộng CRUD đầy đủ cho danh mục, kích cỡ và ảnh sản phẩm gửi kèm trong tin nhắn CSKH.', phase: 'Skeleton' }
  ];

  constructor(
    private variantService: CatalogVariantService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.variantService.getVariantsBySku('AT-01').subscribe({
      next: (res) => {
        this.pingLoading = false;
        this.pingResult = `Kết nối GET /api/v1/catalog/variants/AT-01 (skeleton) thành công — ${(res.data || []).length} biến thể.`;
      },
      error: (err) => {
        this.pingLoading = false;
        this.pingResult = this.apiError.normalize(err, 'Không truy cập được /api/v1/catalog/variants').message;
      }
    });
  }
}
