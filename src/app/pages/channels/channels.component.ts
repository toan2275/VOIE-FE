import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { BaseURL } from '../../../environments/BaseURL';
import { UpsertChannelConfigRequest } from '../../dto/request/Channel/ChannelConfigRequest';
import { ChannelConfigResponse } from '../../dto/response/Channel/ChannelConfigResponse';
import { UiErrorState, emptyUiError, toUiError } from '../../helper/catalog-utils';
import { PostPlatform } from '../../helper/enums/PostPlatform';
import { ChannelConfigService } from '../../service/ChannelService/channel-config.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';

@Component({
  selector: 'app-channels',
  templateUrl: './channels.component.html',
  styleUrls: ['./channels.component.css']
})
export class ChannelsComponent implements OnInit {
  readonly platforms: PostPlatform[] = ['FACEBOOK', 'MULTI_CHANNEL', 'INTERNAL'];
  readonly webhookCallbackUrl = `${BaseURL.API_URL}webhooks/facebook`;

  loading = false;
  pageError: UiErrorState = emptyUiError();
  channels: ChannelConfigResponse[] = [];
  togglingMap: Record<string, boolean> = {};
  verifyingMap: Record<string, boolean> = {};
  syncingMap: Record<string, boolean> = {};

  // Add / Edit Channel Modal
  modalOpen = false;
  editingChannel: ChannelConfigResponse | null = null;
  savingChannel = false;
  modalError: UiErrorState = emptyUiError();
  channelForm: FormGroup;

  // Delete Channel Modal
  deleteModalOpen = false;
  deletingChannel = false;
  channelPendingDelete: ChannelConfigResponse | null = null;

  // Live Webhook Verify Diagnostic (calls real GET /api/v1/webhooks/facebook)
  verifyCheckToken = '';
  verifyCheckChallenge = 'VOIE_CHECK_OK';
  verifyingWebhook = false;
  verifyResultSuccess: boolean | null = null;
  verifyResultMessage = '';

  constructor(
    private fb: FormBuilder,
    private channelService: ChannelConfigService,
    private apiError: ApiErrorService,
    private toastr: ToastrService
  ) {
    this.channelForm = this.fb.group({
      platform: ['FACEBOOK', [Validators.required]],
      page_id: ['', [Validators.required, Validators.maxLength(100)]],
      page_name: ['', [Validators.required, Validators.maxLength(150)]],
      access_token: ['', [Validators.maxLength(500)]],
      verify_token: ['', [Validators.maxLength(150)]],
      webhook_enabled: [false]
    });
  }

  ngOnInit(): void {
    this.loadChannels();
  }

  get connectedCount(): number {
    return this.channels.filter((c) => c.status === 'CONNECTED').length;
  }

  get webhookActiveCount(): number {
    return this.channels.filter((c) => c.webhook_enabled).length;
  }

  get tokenConfiguredCount(): number {
    return this.channels.filter((c) => c.has_access_token).length;
  }

  loadChannels(): void {
    this.loading = true;
    this.pageError = emptyUiError();
    this.channelService.getAllChannels().subscribe({
      next: (res) => {
        this.loading = false;
        this.channels = res.data ?? [];
      },
      error: (err) => {
        this.loading = false;
        this.pageError = toUiError(this.apiError.normalize(err, 'Không tải được cấu hình kênh bán'));
      }
    });
  }

  openCreateModal(): void {
    this.editingChannel = null;
    this.modalError = emptyUiError();
    this.channelForm.get('page_id')?.enable();
    this.channelForm.reset({
      platform: 'FACEBOOK',
      page_id: '',
      page_name: '',
      access_token: '',
      verify_token: '',
      webhook_enabled: false
    });
    this.modalOpen = true;
  }

  openEditModal(channel: ChannelConfigResponse): void {
    this.editingChannel = channel;
    this.modalError = emptyUiError();
    this.channelForm.get('page_id')?.disable();
    this.channelForm.reset({
      platform: channel.platform,
      page_id: channel.page_id,
      page_name: channel.page_name,
      access_token: '',
      verify_token: channel.verify_token ?? '',
      webhook_enabled: channel.webhook_enabled
    });
    this.modalOpen = true;
  }

  closeModal(): void {
    this.modalOpen = false;
    this.editingChannel = null;
  }

  generateVerifyToken(): void {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    let token = 'voie_wh_';
    for (const b of bytes) {
      token += chars[b % chars.length];
    }
    this.channelForm.patchValue({ verify_token: token });
  }

  submitChannel(): void {
    if (this.channelForm.invalid) {
      this.channelForm.markAllAsTouched();
      return;
    }
    const raw = this.channelForm.getRawValue();
    const request: UpsertChannelConfigRequest = {
      platform: raw.platform,
      page_id: raw.page_id.trim(),
      page_name: raw.page_name.trim(),
      access_token: raw.access_token?.trim() || undefined,
      verify_token: raw.verify_token?.trim() || undefined,
      webhook_enabled: !!raw.webhook_enabled
    };

    this.savingChannel = true;
    this.modalError = emptyUiError();
    this.channelService.upsertChannel(request).subscribe({
      next: () => {
        this.savingChannel = false;
        this.closeModal();
        this.toastr.success('Đã lưu cấu hình kênh bán & bảo mật token.');
        this.loadChannels();
      },
      error: (err) => {
        this.savingChannel = false;
        this.modalError = toUiError(this.apiError.normalize(err, 'Không lưu được cấu hình kênh bán'));
      }
    });
  }

  toggleWebhook(channel: ChannelConfigResponse): void {
    this.togglingMap[channel.id] = true;
    const nextState = !channel.webhook_enabled;
    this.channelService.toggleWebhook(channel.id, nextState).subscribe({
      next: (res) => {
        this.togglingMap[channel.id] = false;
        if (res.data) {
          this.channels = this.channels.map((c) => (c.id === channel.id ? res.data! : c));
        }
        this.toastr.success(nextState ? 'Đã bật nhận Webhook.' : 'Đã tạm tắt Webhook.');
      },
      error: (err) => {
        this.togglingMap[channel.id] = false;
        this.toastr.error(this.apiError.normalize(err, 'Không cập nhật được trạng thái Webhook').message);
      }
    });
  }

  verifyChannel(channel: ChannelConfigResponse): void {
    this.verifyingMap[channel.id] = true;
    this.channelService.verifyChannel(channel.id).subscribe({
      next: (res) => {
        this.verifyingMap[channel.id] = false;
        if (res.data) {
          this.channels = this.channels.map((c) => (c.id === channel.id ? res.data! : c));
        }
        this.toastr.success(`Đã xác thực Fanpage "${res.data?.page_name || channel.page_name}" qua Facebook Graph API.`);
      },
      error: (err) => {
        this.verifyingMap[channel.id] = false;
        this.toastr.error(this.apiError.normalize(err, 'Xác thực token Fanpage thất bại').message);
      }
    });
  }

  syncChannel(channel: ChannelConfigResponse): void {
    this.syncingMap[channel.id] = true;
    this.channelService.syncChannel(channel.id).subscribe({
      next: (res) => {
        this.syncingMap[channel.id] = false;
        const msg = res.data?.message || 'Đã đồng bộ bài đăng và bình luận từ Facebook.';
        this.toastr.success(msg);
        this.loadChannels();
      },
      error: (err) => {
        this.syncingMap[channel.id] = false;
        this.toastr.error(this.apiError.normalize(err, 'Không đồng bộ được dữ liệu từ Facebook Graph API').message);
      }
    });
  }

  openDeleteChannelModal(channel: ChannelConfigResponse): void {
    this.channelPendingDelete = channel;
    this.deleteModalOpen = true;
  }

  closeDeleteChannelModal(): void {
    if (this.deletingChannel) {
      return;
    }
    this.deleteModalOpen = false;
    this.channelPendingDelete = null;
  }

  confirmDeleteChannel(): void {
    if (!this.channelPendingDelete) {
      return;
    }
    const targetId = this.channelPendingDelete.id;
    this.deletingChannel = true;
    this.channelService.deleteChannel(targetId).subscribe({
      next: () => {
        this.deletingChannel = false;
        this.deleteModalOpen = false;
        this.channelPendingDelete = null;
        this.channels = this.channels.filter((c) => c.id !== targetId);
        this.toastr.success('Đã xóa cấu hình kênh bán.');
      },
      error: (err) => {
        this.deletingChannel = false;
        this.toastr.error(this.apiError.normalize(err, 'Không xóa được cấu hình kênh bán').message);
      }
    });
  }

  runWebhookHandshakeCheck(): void {
    const token = this.verifyCheckToken.trim();
    if (!token) {
      this.toastr.warning('Vui lòng nhập Verify Token cần kiểm tra.');
      return;
    }
    const expectedChallenge = this.verifyCheckChallenge.trim() || 'VOIE_CHECK_OK';
    this.verifyingWebhook = true;
    this.verifyResultSuccess = null;
    this.verifyResultMessage = '';

    this.channelService.verifyWebhookChallenge(token, expectedChallenge).subscribe({
      next: (returnedChallenge) => {
        this.verifyingWebhook = false;
        this.verifyResultSuccess = true;
        this.verifyResultMessage = `HTTP 200 OK — Webhook trả đúng challenge "${returnedChallenge}".`;
      },
      error: (err) => {
        this.verifyingWebhook = false;
        this.verifyResultSuccess = false;
        const status = err?.status ?? 'ERR';
        this.verifyResultMessage = `HTTP ${status} — Token không khớp hoặc chưa bật Webhook ở bất kỳ kênh nào.`;
      }
    });
  }

  copyText(value: string | null | undefined, label: string): void {
    if (!value) {
      return;
    }
    navigator.clipboard?.writeText(value).then(
      () => this.toastr.success(`Đã sao chép ${label}.`),
      () => this.toastr.warning(`Không sao chép tự động được ${label}.`)
    );
  }

  useChannelVerifyToken(channel: ChannelConfigResponse): void {
    if (channel.verify_token) {
      this.verifyCheckToken = channel.verify_token;
      this.runWebhookHandshakeCheck();
    }
  }

  getPlatformLabel(platform: PostPlatform): string {
    switch (platform) {
      case 'FACEBOOK':
        return 'Facebook Page';
      case 'MULTI_CHANNEL':
        return 'Đa kênh';
      default:
        return 'Nội bộ';
    }
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'CONNECTED':
        return 'badge-success';
      case 'CONFIGURED':
        return 'badge-warning';
      default:
        return 'badge-draft';
    }
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'CONNECTED':
        return 'Đã kết nối';
      case 'CONFIGURED':
        return 'Chờ kích hoạt đủ';
      default:
        return 'Ngắt kết nối';
    }
  }
}
