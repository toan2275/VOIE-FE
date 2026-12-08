import { Component } from '@angular/core';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ChannelConfigService } from '../../service/ChannelService/channel-config.service';
import { ScaffoldEndpointItem, ScaffoldFeatureItem } from '../../share/module-scaffold/module-scaffold.component';

@Component({
  selector: 'app-channels',
  templateUrl: './channels.component.html'
})
export class ChannelsComponent {
  pingLoading = false;
  pingResult = '';

  readonly endpoints: ScaffoldEndpointItem[] = [
    { method: 'GET', path: '/api/v1/channels', purpose: 'Danh sách Fanpage / kênh bán đã cấu hình', permission: 'PERM_ADMIN_MANAGE' },
    { method: 'POST', path: '/api/v1/channels', purpose: 'Thêm hoặc cập nhật cấu hình Page ID & Token', permission: 'PERM_ADMIN_MANAGE' },
    { method: 'PATCH', path: '/api/v1/channels/{id}/webhook', purpose: 'Bật hoặc tắt webhook nhận bình luận / tin nhắn', permission: 'PERM_ADMIN_MANAGE' },
    { method: 'POST', path: '/api/v1/webhooks/facebook', purpose: 'Endpoint nhận sự kiện comment từ Facebook Graph Webhook', permission: 'Public (X-Hub-Signature-256)' }
  ];

  readonly features: ScaffoldFeatureItem[] = [
    { title: 'Kết nối Facebook Fanpage', description: 'Lưu trữ cấu hình Page ID, Verify Token, kiểm tra kết nối Graph API theo từng page.', phase: 'Skeleton' },
    { title: 'Đồng bộ bài đăng & Webhook Log', description: 'Theo dõi trạng thái xác thực webhook và lịch sử sự kiện bình luận / Messenger đổ về.', phase: 'Skeleton' }
  ];

  constructor(
    private channelService: ChannelConfigService,
    private apiError: ApiErrorService
  ) {}

  onTestConnection(): void {
    this.pingLoading = true;
    this.channelService.getAllChannels().subscribe({
      next: (res) => {
        this.pingLoading = false;
        this.pingResult = res.message || 'Kết nối GET /api/v1/channels (skeleton) thành công.';
      },
      error: (err) => {
        this.pingLoading = false;
        this.pingResult = this.apiError.normalize(err, 'Không truy cập được /api/v1/channels').message;
      }
    });
  }
}
