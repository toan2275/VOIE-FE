import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, forkJoin, takeUntil } from 'rxjs';
import {
  PermissionItemResponse,
  RoleItemResponse
} from '../../dto/response/User/UserManagementResponse';
import {
  UiErrorState,
  emptyUiError,
  toUiError
} from '../../helper/catalog-utils';
import { RbacService } from '../../service/RbacService/rbac.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';

interface PermissionGroup {
  resource: string;
  items: PermissionItemResponse[];
}

@Component({
  selector: 'app-rbac',
  templateUrl: './rbac.component.html',
  styleUrls: ['./rbac.component.css']
})
export class RbacComponent implements OnInit, OnDestroy {
  loading = false;
  errorState: UiErrorState = emptyUiError();
  roles: RoleItemResponse[] = [];
  permissions: PermissionItemResponse[] = [];
  permissionGroups: PermissionGroup[] = [];

  modalOpen = false;
  isEditMode = false;
  savingRole = false;
  formError: UiErrorState = emptyUiError();

  formCode = '';
  formName = '';
  formDescription = '';
  selectedPermCodes = new Set<string>();

  private readonly destroy$ = new Subject<void>();

  constructor(
    private rbacService: RbacService,
    private apiError: ApiErrorService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.loadRbacMatrix();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadRbacMatrix(): void {
    this.loading = true;
    this.errorState = emptyUiError();

    forkJoin({
      roles: this.rbacService.getRoles(),
      permissions: this.rbacService.getPermissions()
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ roles, permissions }) => {
          this.loading = false;
          this.roles = roles.data || [];
          this.permissions = permissions.data || [];
          this.permissionGroups = this.groupPermissionsByResource(this.permissions);
        },
        error: (err) => {
          this.loading = false;
          this.errorState = toUiError(
            this.apiError.normalize(err, 'Không tải được ma trận phân quyền RBAC.')
          );
        }
      });
  }

  roleHasPermission(role: RoleItemResponse, permCode: string): boolean {
    return (role.permissions || []).includes(permCode);
  }

  getRoleDisplayName(role: RoleItemResponse): string {
    switch ((role.code || '').toUpperCase()) {
      case 'ROLE_ADMIN':
        return 'Quản trị viên';
      case 'ROLE_USER':
        return 'Nhân viên';
      default:
        return role.name || role.code;
    }
  }

  openCreateRoleModal(): void {
    this.isEditMode = false;
    this.formCode = '';
    this.formName = '';
    this.formDescription = '';
    this.selectedPermCodes = new Set<string>();
    this.formError = emptyUiError();
    this.modalOpen = true;
  }

  openEditRoleModal(role: RoleItemResponse): void {
    this.isEditMode = true;
    this.formCode = role.code;
    this.formName = role.name;
    this.formDescription = role.description || '';
    this.selectedPermCodes = new Set(role.permissions || []);
    this.formError = emptyUiError();
    this.modalOpen = true;
  }

  closeModal(): void {
    this.modalOpen = false;
  }

  togglePermission(code: string): void {
    if (this.selectedPermCodes.has(code)) {
      this.selectedPermCodes.delete(code);
    } else {
      this.selectedPermCodes.add(code);
    }
  }

  submitRole(): void {
    if (!this.formCode.trim() || !this.formName.trim()) {
      this.toastr.warning('Vui lòng nhập đầy đủ mã vai trò và tên hiển thị.');
      return;
    }

    this.savingRole = true;
    this.formError = emptyUiError();

    this.rbacService
      .upsertRole({
        code: this.formCode.trim().toUpperCase(),
        name: this.formName.trim(),
        description: this.formDescription.trim() || undefined,
        permission_codes: Array.from(this.selectedPermCodes)
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.savingRole = false;
          this.modalOpen = false;
          this.toastr.success('Đã lưu vai trò RBAC và đồng bộ xóa cache Redis.');
          this.loadRbacMatrix();
        },
        error: (err) => {
          this.savingRole = false;
          this.formError = toUiError(
            this.apiError.normalize(err, 'Không lưu được cấu hình vai trò RBAC.')
          );
        }
      });
  }

  getResourceLabel(resource?: string | null): string {
    switch ((resource || '').trim().toUpperCase()) {
      case 'CATALOG':
        return 'Sản phẩm & Phân loại';
      case 'COMMENT':
        return 'Bình luận khách hàng';
      case 'ORDER':
        return 'Đơn hàng & Chốt đơn';
      case 'POST':
        return 'Bài đăng bán hàng';
      case 'USER':
        return 'Quản lý người dùng';
      case 'ADMIN':
      case 'SYSTEM':
        return 'Quản trị hệ thống';
      default:
        return resource || 'Khác';
    }
  }

  getPermissionLabel(perm: PermissionItemResponse): string {
    const map: Record<string, string> = {
      PERM_CATALOG_READ: 'Xem Catalog & Phân loại',
      PERM_CATALOG_UPDATE: 'Thêm / Sửa Catalog & Phân loại',
      PERM_COMMENT_WRITE: 'Duyệt & Trả lời bình luận',
      PERM_ORDER_CREATE: 'Tạo đơn hàng & Khách hàng',
      PERM_ORDER_EXTRACT: 'Chốt đơn Pancake & Trích xuất AI',
      PERM_ORDER_READ: 'Xem Đơn hàng, Khách hàng & Báo cáo',
      PERM_ORDER_REVIEW: 'Duyệt chốt / Từ chối / Hủy đơn hàng',
      PERM_POST_READ: 'Xem Bài đăng & Bình luận',
      PERM_POST_WRITE: 'Tạo / Sửa / Xóa Bài đăng',
      PERM_USER_READ: 'Xem danh sách người dùng',
      PERM_ADMIN_MANAGE: 'Quản trị hệ thống (User, RBAC, Kênh, Nhật ký)'
    };
    return map[(perm.code || '').toUpperCase()] || perm.name || perm.code;
  }

  private groupPermissionsByResource(list: PermissionItemResponse[]): PermissionGroup[] {
    const map = new Map<string, PermissionItemResponse[]>();
    for (const perm of list) {
      const key = (perm.resource || 'OTHER').toUpperCase();
      if (!map.has(key)) {
        map.set(key, []);
      }
      map.get(key)!.push(perm);
    }
    return Array.from(map.entries()).map(([resource, items]) => ({ resource, items }));
  }
}
