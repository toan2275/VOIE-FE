import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject, forkJoin, takeUntil } from 'rxjs';
import { ActionType } from '../../../dto/request/Permission/PermissionRequest';
import { AccountStatus, UserAccountResponse } from '../../../dto/response/User/UserManagementResponse';
import { UiErrorState, emptyUiError, toUiError } from '../../../helper/catalog-utils';
import { AuthService } from '../../../service/AuthService/auth-service.service';
import { ApiErrorService } from '../../../service/SystemService/api-error.service';
import { ToastrService } from '../../../service/SystemService/toastr.service';
import { UserManagementService } from '../../../service/UserService/user-management.service';

interface PermissionGroup {
  group: string;
  items: string[];
}

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit, OnDestroy {
  loading = false;
  saving = false;
  checkingPermission = false;
  pageError: UiErrorState = emptyUiError();
  saveError: UiErrorState = emptyUiError();

  profile: UserAccountResponse | null = null;
  permissions: string[] = [];
  permSearch = '';

  checkResource = 'ORDER';
  checkAction: ActionType = 'READ';
  checkResult: { resource: string; action: ActionType; allowed: boolean } | null = null;

  readonly resourceSuggestions = ['ORDER', 'CATALOG', 'POST', 'USER', 'ADMIN', 'REPORT'];
  readonly actionSuggestions: ActionType[] = ['READ', 'CREATE', 'WRITE', 'UPDATE', 'DELETE', 'EXPORT'];

  profileForm: FormGroup;
  private readonly destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private userManagementService: UserManagementService,
    private authService: AuthService,
    private apiError: ApiErrorService,
    private toastr: ToastrService
  ) {
    this.profileForm = this.fb.group({
      first_name: ['', [Validators.maxLength(100)]],
      last_name: ['', [Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
      phone_number: ['', [Validators.maxLength(30)]],
      address: ['', [Validators.maxLength(255)]]
    });
  }

  ngOnInit(): void {
    this.loadProfileAndPermissions();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get filteredPermissionGroups(): PermissionGroup[] {
    const query = this.permSearch.trim().toLowerCase();
    const filtered = query
      ? this.permissions.filter((p) => {
          const label = this.getPermissionLabel(p).toLowerCase();
          return label.includes(query) || p.toLowerCase().includes(query);
        })
      : this.permissions;

    const grouped = new Map<string, string[]>();
    for (const perm of filtered) {
      const parts = perm.replace(/^PERM_/, '').split('_');
      const groupKey = parts[0] || 'OTHER';
      const list = grouped.get(groupKey) ?? [];
      list.push(perm);
      grouped.set(groupKey, list);
    }

    return Array.from(grouped.entries()).map(([group, items]) => ({ group, items }));
  }

  getStatusLabel(status?: AccountStatus | string | null): string {
    switch ((status || '').toUpperCase()) {
      case 'ACTIVE':
        return 'Đang hoạt động';
      case 'INACTIVE':
        return 'Tạm ngưng';
      case 'SUSPENDED':
        return 'Bị khóa';
      default:
        return status || '—';
    }
  }

  getRoleLabel(role?: string | null): string {
    switch ((role || '').toUpperCase()) {
      case 'ROLE_ADMIN':
        return 'Quản trị viên';
      case 'ROLE_USER':
        return 'Nhân viên';
      default:
        return role || '—';
    }
  }

  getGroupLabel(groupKey: string): string {
    const labels: Record<string, string> = {
      ADMIN: 'Quản trị hệ thống',
      CATALOG: 'Danh mục & Kho',
      COMMENT: 'Bình luận khách hàng',
      ORDER: 'Đơn hàng & Chốt đơn',
      POST: 'Bài đăng bán hàng',
      USER: 'Quản lý người dùng',
      REPORT: 'Báo cáo & Thống kê'
    };
    return labels[groupKey.toUpperCase()] || groupKey;
  }

  getPermissionLabel(code: string): string {
    const labels: Record<string, string> = {
      PERM_ADMIN_MANAGE: 'Quản trị phân quyền, kênh bán & nhật ký',
      PERM_CATALOG_READ: 'Xem Catalog & Phân loại, tồn kho',
      PERM_CATALOG_UPDATE: 'Thêm / sửa Catalog & Phân loại, tồn kho',
      PERM_COMMENT_WRITE: 'Phản hồi bình luận khách hàng',
      PERM_ORDER_CREATE: 'Tạo đơn hàng nháp',
      PERM_ORDER_EXTRACT: 'Chốt đơn Pancake & trích xuất AI',
      PERM_ORDER_READ: 'Xem Đơn hàng, Khách hàng & Dashboard',
      PERM_ORDER_REVIEW: 'Duyệt chốt / hủy đơn hàng',
      PERM_POST_READ: 'Xem bài đăng & bình luận',
      PERM_POST_WRITE: 'Tạo / sửa / đăng bài bán hàng',
      PERM_USER_READ: 'Xem danh sách người dùng',
      PERM_USER_UPDATE: 'Cập nhật tài khoản người dùng'
    };
    return labels[code.toUpperCase()] || code;
  }

  get fullNameDisplay(): string {
    if (!this.profile) {
      return '—';
    }
    const parts = [this.profile.first_name, this.profile.last_name].filter(
      (p) => p && p.trim().length > 0
    );
    return parts.length > 0 ? parts.join(' ') : this.profile.username;
  }

  loadProfileAndPermissions(): void {
    this.loading = true;
    this.pageError = emptyUiError();

    forkJoin({
      profileRes: this.userManagementService.getMyProfile(),
      perms: this.authService.ensurePermissionsLoaded(true)
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ profileRes, perms }) => {
          this.loading = false;
          this.profile = profileRes.data ?? null;
          this.permissions = [...(perms ?? [])].sort();
          if (this.profile) {
            this.profileForm.reset({
              first_name: this.profile.first_name ?? '',
              last_name: this.profile.last_name ?? '',
              email: this.profile.email ?? '',
              phone_number: this.profile.phone_number ?? '',
              address: this.profile.address ?? ''
            });
          }
        },
        error: (err) => {
          this.loading = false;
          this.pageError = toUiError(this.apiError.normalize(err, 'Không tải được hồ sơ và quyền người dùng.'));
        }
      });
  }

  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }
    const raw = this.profileForm.getRawValue();
    this.saving = true;
    this.saveError = emptyUiError();

    this.userManagementService
      .updateMyProfile({
        first_name: raw.first_name?.trim() || undefined,
        last_name: raw.last_name?.trim() || undefined,
        email: raw.email.trim(),
        phone_number: raw.phone_number?.trim() || undefined,
        address: raw.address?.trim() || undefined
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.saving = false;
          if (res.data) {
            this.profile = res.data;
          }
          this.toastr.success(res.message || 'Cập nhật hồ sơ cá nhân thành công.');
        },
        error: (err) => {
          this.saving = false;
          this.saveError = toUiError(this.apiError.normalize(err, 'Không cập nhật được hồ sơ cá nhân.'));
        }
      });
  }

  runPermissionCheck(): void {
    const resource = this.checkResource.trim().toUpperCase();
    const action = this.checkAction;
    if (!resource || !action) {
      this.toastr.warning('Vui lòng nhập đầy đủ Resource và Action cần kiểm tra.');
      return;
    }
    this.checkingPermission = true;
    this.authService
      .checkPermission({ resource, action })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.checkingPermission = false;
          this.checkResult = {
            resource,
            action,
            allowed: Boolean(res.data?.allowed)
          };
        },
        error: (err) => {
          this.checkingPermission = false;
          this.toastr.error(this.apiError.normalize(err, 'Không kiểm tra được quyền RBAC.').message);
        }
      });
  }

  getStatusBadgeClass(status?: AccountStatus): string {
    switch (status) {
      case 'ACTIVE':
        return 'badge-success';
      case 'INACTIVE':
        return 'badge-warning';
      case 'SUSPENDED':
      case 'DELETED':
        return 'badge-danger';
      default:
        return 'badge-draft';
    }
  }
}
