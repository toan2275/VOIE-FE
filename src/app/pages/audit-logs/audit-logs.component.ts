import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { AuditLogResponse } from '../../dto/response/Audit/AuditLogResponse';
import {
  CATALOG_PAGE_SIZE_OPTIONS,
  DEFAULT_CATALOG_PAGE_SIZE,
  UiErrorState,
  emptyUiError,
  toUiError
} from '../../helper/catalog-utils';
import { AuditLogService } from '../../service/AuditService/audit-log.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';

@Component({
  selector: 'app-audit-logs',
  templateUrl: './audit-logs.component.html',
  styleUrls: ['./audit-logs.component.css']
})
export class AuditLogsComponent implements OnInit, OnDestroy {
  readonly moduleOptions: Array<{ value: string; label: string }> = [
    { value: '', label: 'Tất cả phân hệ' },
    { value: 'ORDER', label: 'Đơn hàng' },
    { value: 'USER', label: 'Người dùng' },
    { value: 'RBAC', label: 'Phân quyền' },
    { value: 'CATALOG', label: 'Catalog & Kho' },
    { value: 'CHANNEL', label: 'Kênh Facebook' }
  ];

  readonly pageSizeOptions = CATALOG_PAGE_SIZE_OPTIONS;

  loading = false;
  errorState: UiErrorState = emptyUiError();
  logs: AuditLogResponse[] = [];
  totalElements = 0;
  selectedModule = '';
  page = 0;
  size = DEFAULT_CATALOG_PAGE_SIZE;

  selectedLog: AuditLogResponse | null = null;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private auditLogService: AuditLogService,
    private apiError: ApiErrorService
  ) {}

  ngOnInit(): void {
    this.loadLogs();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onModuleChange(moduleValue: string): void {
    this.selectedModule = moduleValue;
    this.page = 0;
    this.loadLogs();
  }

  onPageChange(nextPage: number): void {
    this.page = nextPage;
    this.loadLogs();
  }

  onPageSizeChange(nextSize: number): void {
    this.size = nextSize;
    this.page = 0;
    this.loadLogs();
  }

  loadLogs(): void {
    this.loading = true;
    this.errorState = emptyUiError();

    this.auditLogService
      .getAuditLogs(this.selectedModule || undefined, this.page, this.size)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.loading = false;
          this.logs = res.data?.content || [];
          this.totalElements = res.data?.total_elements || 0;
        },
        error: (err) => {
          this.loading = false;
          this.errorState = toUiError(
            this.apiError.normalize(err, 'Không tải được nhật ký thao tác hệ thống.')
          );
        }
      });
  }

  openDetail(item: AuditLogResponse): void {
    this.selectedLog = item;
  }

  closeDetail(): void {
    this.selectedLog = null;
  }

  getModuleLabel(moduleName?: string | null): string {
    switch ((moduleName || '').toUpperCase()) {
      case 'ORDER':
        return 'Đơn hàng';
      case 'USER':
        return 'Người dùng';
      case 'RBAC':
        return 'Phân quyền';
      case 'CATALOG':
        return 'Catalog & Kho';
      case 'CHANNEL':
        return 'Kênh Facebook';
      default:
        return moduleName || 'Hệ thống';
    }
  }

  getActionLabel(actionName?: string | null): string {
    switch ((actionName || '').toUpperCase()) {
      case 'CONFIRM_ORDER':
        return 'Xác nhận chốt đơn';
      case 'CANCEL_ORDER':
        return 'Hủy đơn hàng';
      case 'REJECT_ORDER':
        return 'Từ chối đơn nháp';
      case 'UPDATE_ORDER':
        return 'Chỉnh sửa đơn nháp';
      case 'SYNC_FACEBOOK':
        return 'Đồng bộ Facebook';
      case 'TOGGLE_WEBHOOK':
        return 'Bật/tắt đồng bộ tự động';
      case 'UPSERT_VARIANT':
        return 'Cập nhật phân loại, tồn kho';
      case 'UPSERT_PRODUCT':
        return 'Cập nhật sản phẩm';
      case 'UPDATE_ROLE_PERMISSIONS':
        return 'Cập nhật phân quyền';
      case 'CREATE_ROLE':
        return 'Tạo vai trò mới';
      case 'UPDATE_USER_STATUS':
        return 'Đổi trạng thái tài khoản';
      case 'ASSIGN_ROLES':
        return 'Cập nhật vai trò người dùng';
      default:
        return actionName || 'Thao tác hệ thống';
    }
  }

  parseChangeEntries(raw?: string | null): Array<{ label: string; value: string }> {
    if (!raw) {
      return [{ label: 'Ghi chú', value: 'Không có dữ liệu thay đổi' }];
    }
    const keyMap: Record<string, string> = {
      status: 'Trạng thái',
      token: 'Mã truy cập',
      access_token: 'Mã truy cập',
      password: 'Mật khẩu',
      roles: 'Vai trò',
      permissions: 'Quyền hạn',
      cancel_reason: 'Lý do hủy',
      stock_quantity: 'Tồn kho',
      price_vnd: 'Giá bán',
      total_amount_vnd: 'Tổng tiền'
    };
    const valMap: Record<string, string> = {
      PENDING_REVIEW: 'Chờ duyệt',
      CONFIRMED: 'Đã chốt đơn',
      RETURN_REQUESTED: 'Yêu cầu trả/đổi',
      RETURNED: 'Đã trả hàng',
      REJECTED: 'Đã từ chối',
      CANCELLED: 'Đã hủy',
      ACTIVE: 'Đang hoạt động',
      INACTIVE: 'Tạm ngưng',
      SUSPENDED: 'Bị khóa',
      '***MASKED***': 'Đã ẩn bảo mật'
    };
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const entries = Object.entries(parsed).map(([k, v]) => {
          const rawVal = Array.isArray(v) ? v.join(', ') : String(v ?? '—');
          return {
            label: keyMap[k] || k,
            value: valMap[rawVal] || rawVal
          };
        });
        return entries.length ? entries : [{ label: 'Ghi chú', value: 'Không có thay đổi' }];
      }
      return [{ label: 'Nội dung', value: String(parsed) }];
    } catch {
      return [{ label: 'Nội dung', value: raw }];
    }
  }

  getModuleBadgeClass(moduleName?: string | null): string {
    switch ((moduleName || '').toUpperCase()) {
      case 'ORDER':
        return 'badge-success';
      case 'USER':
        return 'badge-indigo';
      case 'RBAC':
        return 'badge-warning';
      case 'CHANNEL':
        return 'badge-info';
      default:
        return 'badge-draft';
    }
  }
}
