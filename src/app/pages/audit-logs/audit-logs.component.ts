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
    { value: 'RBAC', label: 'Phân quyền RBAC' },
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

  formatJsonPretty(raw?: string | null): string {
    if (!raw) {
      return '—';
    }
    try {
      return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      return raw;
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
