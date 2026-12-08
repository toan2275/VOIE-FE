import { Component } from '@angular/core';
import { CatalogService } from '../../service/CatalogService/catalog.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-catalog',
  templateUrl: './catalog.component.html'
})
export class CatalogComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'GET', path: '/api/v1/catalog', purpose: 'Lấy tổng quan categories, products, colors & sizes', permission: 'Public' },
    { method: 'GET', path: '/api/v1/catalog/products', purpose: 'Tìm kiếm & phân trang sản phẩm active', permission: 'Public' },
    { method: 'POST', path: '/api/v1/catalog/products', purpose: 'Thêm mới hoặc cập nhật sản phẩm SKU', permission: 'PERM_CATALOG_UPDATE' },
    { method: 'POST', path: '/api/v1/catalog/colors', purpose: 'Thêm mới hoặc cập nhật màu sắc & alias', permission: 'PERM_CATALOG_UPDATE' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Danh mục 7 nhóm áo & SKU chuẩn', description: 'Quản lý mã SKU, danh mục và từ khóa nhận diện (aliases).', phase: 'Skeleton' },
    { title: 'Bảng màu & Kích cỡ chuẩn hóa', description: 'Chuẩn hóa màu/size và đánh dấu các cụm từ mơ hồ cần hỏi lại khách.', phase: 'Skeleton' }
  ];

  constructor(
    private catalogService: CatalogService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.catalogService.getOverview().subscribe({
      next: (res) => {
        this.pingLoading = false;
        const count = res.data?.products?.length ?? 0;
        this.pingResult = `GET /api/v1/catalog (skeleton) OK — ${count} sản phẩm trả về.`;
      },
      error: (err) => {
        this.pingLoading = false;
        this.pingResult = this.apiError.normalize(err, 'Không truy cập được /api/v1/catalog').message;
      }
    });
  }
}
