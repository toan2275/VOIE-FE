import { Component } from '@angular/core';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { SalePostService } from '../../service/SalePostService/sale-post.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-sale-posts',
  templateUrl: './sale-posts.component.html'
})
export class SalePostsComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'GET', path: '/api/v1/posts', purpose: 'Danh sách bài đăng bán áo (lọc status, platform)', permission: 'Public / PERM_POST_READ' },
    { method: 'POST', path: '/api/v1/posts', purpose: 'Tạo bài đăng mới gắn SKU catalog', permission: 'PERM_POST_WRITE' },
    { method: 'PATCH', path: '/api/v1/posts/{id}', purpose: 'Cập nhật bài đăng & bật/tắt auto-reply', permission: 'PERM_POST_WRITE' },
    { method: 'GET', path: '/api/v1/posts/{postId}/comments', purpose: 'Danh sách bình luận & phản hồi AI', permission: 'Public / PERM_POST_READ' },
    { method: 'POST', path: '/api/v1/posts/{postId}/comments', purpose: 'Tiếp nhận bình luận -> AI phân loại & tạo đơn nháp', permission: 'Public + RateLimit' },
    { method: 'POST', path: '/api/v1/posts/{postId}/comments/{commentId}/approve-reply', purpose: 'Duyệt / chỉnh sửa câu trả lời AI & gửi Facebook', permission: 'PERM_COMMENT_WRITE' },
    { method: 'POST', path: '/api/v1/posts/{postId}/comments/{commentId}/regenerate-reply', purpose: 'Tái trích xuất & sinh lại câu trả lời AI', permission: 'PERM_COMMENT_WRITE' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Quản lý bài đăng bán áo', description: 'Tạo bài viết gắn SKU, giá niêm yết, kênh đăng và cấu hình auto-reply / auto-create draft order.', phase: 'BE Ready' },
    { title: 'Hàng đợi bình luận & Ý định AI', description: 'Hiển thị ORDER_INTENT, PRODUCT_INQUIRY, OUT_OF_CATALOG kèm dữ liệu trích xuất và đơn nháp liên kết.', phase: 'BE Ready' },
    { title: 'Duyệt & Sinh lại câu trả lời AI', description: 'Cho phép CSKH sửa nội dung gợi ý trước khi phản hồi hoặc bấm regenerate qua Gemini/OpenAI.', phase: 'BE Ready' }
  ];

  constructor(
    private salePostService: SalePostService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.salePostService.getPosts('', '', 0, 5).subscribe({
      next: (res) => {
        this.pingLoading = false;
        const count = res.data?.total_elements ?? res.data?.content?.length ?? 0;
        this.pingResult = `Kết nối GET /api/v1/posts thành công — hiện có ${count} bài đăng trên VOIE-BE.`;
      },
      error: (err) => {
        this.pingLoading = false;
        this.pingResult = this.apiError.normalize(err, 'Không kết nối được /api/v1/posts').message;
      }
    });
  }
}
