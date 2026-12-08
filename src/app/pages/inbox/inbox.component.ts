import { Component } from '@angular/core';
import { ConversationInboxService } from '../../service/ConversationService/conversation-inbox.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-inbox',
  templateUrl: './inbox.component.html'
})
export class InboxComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'GET', path: '/api/v1/conversations-inbox', purpose: 'Danh sách phiên chat lưu DB (lọc OPEN, IN_PROGRESS, CONVERTED_TO_ORDER)', permission: 'PERM_ORDER_READ' },
    { method: 'GET', path: '/api/v1/conversations-inbox/{id}', purpose: 'Chi tiết phiên hội thoại và danh sách lượt nhắn', permission: 'PERM_ORDER_READ' },
    { method: 'POST', path: '/api/v1/conversations-inbox/{id}/messages', purpose: 'Gửi thêm tin nhắn vào thread & đồng bộ trích xuất', permission: 'PERM_ORDER_EXTRACT' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Hộp thư đa kênh lưu DB', description: 'Lưu bền vững hội thoại từ Pancake / Facebook Messenger thay vì dữ liệu JSON tĩnh.', phase: 'Skeleton' },
    { title: 'Phân công nhân viên & Liên kết đơn nháp', description: 'Gán CSKH phụ trách từng thread, đánh dấu trạng thái và mở nhanh đơn nháp liên kết.', phase: 'Skeleton' }
  ];

  constructor(
    private inboxService: ConversationInboxService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.inboxService.getConversations('', 0, 10).subscribe({
      next: (res) => {
        this.pingLoading = false;
        const count = res.data?.total_elements ?? 0;
        this.pingResult = `Kết nối GET /api/v1/conversations-inbox (skeleton) thành công — ${count} phiên chat.`;
      },
      error: (err) => {
        this.pingLoading = false;
        this.pingResult = this.apiError.normalize(err, 'Không truy cập được /api/v1/conversations-inbox').message;
      }
    });
  }
}
