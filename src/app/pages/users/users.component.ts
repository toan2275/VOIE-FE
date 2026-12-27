import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import {
  AccountStatus,
  RoleItemResponse,
  UserAccountResponse
} from '../../dto/response/User/UserManagementResponse';
import {
  CATALOG_PAGE_SIZE_OPTIONS,
  DEFAULT_CATALOG_PAGE_SIZE,
  UiErrorState,
  emptyUiError,
  toUiError
} from '../../helper/catalog-utils';
import { AuthService } from '../../service/AuthService/auth-service.service';
import { RbacService } from '../../service/RbacService/rbac.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';
import { UserManagementService } from '../../service/UserService/user-management.service';

@Component({
  selector: 'app-users',
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.css']
})
export class UsersComponent implements OnInit, OnDestroy {
  readonly pageSizeOptions = CATALOG_PAGE_SIZE_OPTIONS;
  readonly statusOptions: Array<{ value: AccountStatus; label: string }> = [
    { value: 'ACTIVE', label: 'Đang hoạt động' },
    { value: 'INACTIVE', label: 'Tạm ngưng' },
    { value: 'SUSPENDED', label: 'Đã khóa' },
    { value: 'DELETED', label: 'Đã vô hiệu hóa' }
  ];

  loading = false;
  errorState: UiErrorState = emptyUiError();
  users: UserAccountResponse[] = [];
  totalElements = 0;
  page = 0;
  size = DEFAULT_CATALOG_PAGE_SIZE;

  canAdminManage = false;
  currentUsername = '';
  availableRoles: RoleItemResponse[] = [];

  // Role assignment modal
  roleTargetUser: UserAccountResponse | null = null;
  selectedRoleCodes = new Set<string>();
  savingRoles = false;
  roleModalError: UiErrorState = emptyUiError();

  // Status update modal
  statusTargetUser: UserAccountResponse | null = null;
  targetStatus: AccountStatus = 'ACTIVE';
  savingStatus = false;
  statusModalError: UiErrorState = emptyUiError();

  // Create user modal (Admin)
  createModalOpen = false;
  creatingUser = false;
  createModalError: UiErrorState = emptyUiError();
  newUserForm = {
    username: '',
    full_name: '',
    email: '',
    phone_number: '',
    role_code: 'ROLE_USER',
    password: ''
  };

  private readonly destroy$ = new Subject<void>();

  constructor(
    private userService: UserManagementService,
    private rbacService: RbacService,
    private authService: AuthService,
    private apiError: ApiErrorService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.authService.authState$
      .pipe(takeUntil(this.destroy$))
      .subscribe((state) => {
        this.currentUsername = state.username || '';
        this.canAdminManage = this.authService.hasAnyPermission(['PERM_ADMIN_MANAGE']);
      });

    this.loadUsers();
    if (this.canAdminManage) {
      this.loadAvailableRoles();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadUsers(): void {
    this.loading = true;
    this.errorState = emptyUiError();

    this.userService
      .getUsers(this.page, this.size)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.loading = false;
          this.users = res.data?.content || [];
          this.totalElements = res.data?.total_elements || 0;
        },
        error: (err) => {
          this.loading = false;
          this.errorState = toUiError(
            this.apiError.normalize(err, 'Không tải được danh sách tài khoản người dùng.')
          );
        }
      });
  }

  onPageChange(nextPage: number): void {
    this.page = nextPage;
    this.loadUsers();
  }

  onPageSizeChange(nextSize: number): void {
    this.size = nextSize;
    this.page = 0;
    this.loadUsers();
  }

  openRoleModal(user: UserAccountResponse): void {
    this.roleTargetUser = user;
    this.selectedRoleCodes = new Set(user.roles || []);
    this.roleModalError = emptyUiError();
    if (this.availableRoles.length === 0) {
      this.loadAvailableRoles();
    }
  }

  closeRoleModal(): void {
    this.roleTargetUser = null;
  }

  toggleRoleSelection(roleCode: string): void {
    if (this.selectedRoleCodes.has(roleCode)) {
      this.selectedRoleCodes.delete(roleCode);
    } else {
      this.selectedRoleCodes.add(roleCode);
    }
  }

  submitRoleAssignment(): void {
    if (!this.roleTargetUser) {
      return;
    }
    const roleCodes = Array.from(this.selectedRoleCodes);
    if (roleCodes.length === 0) {
      this.toastr.warning('Vui lòng chọn ít nhất 1 vai trò cho tài khoản.');
      return;
    }

    this.savingRoles = true;
    this.roleModalError = emptyUiError();

    this.userService
      .assignRoles(this.roleTargetUser.id, { role_codes: roleCodes })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.savingRoles = false;
          this.roleTargetUser = null;
          if (res.data) {
            this.users = this.users.map((u) => (u.id === res.data!.id ? res.data! : u));
          }
          this.toastr.success('Đã cập nhật vai trò và làm mới cache quyền Redis.');
        },
        error: (err) => {
          this.savingRoles = false;
          this.roleModalError = toUiError(
            this.apiError.normalize(err, 'Không thể cập nhật vai trò người dùng.')
          );
        }
      });
  }

  openStatusModal(user: UserAccountResponse): void {
    this.statusTargetUser = user;
    this.targetStatus = user.status;
    this.statusModalError = emptyUiError();
  }

  closeStatusModal(): void {
    this.statusTargetUser = null;
  }

  submitStatusChange(): void {
    if (!this.statusTargetUser) {
      return;
    }
    this.savingStatus = true;
    this.statusModalError = emptyUiError();

    this.userService
      .updateUserStatus(this.statusTargetUser.id, this.targetStatus)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.savingStatus = false;
          this.statusTargetUser = null;
          if (res.data) {
            this.users = this.users.map((u) => (u.id === res.data!.id ? res.data! : u));
          }
          this.toastr.success('Đã cập nhật trạng thái tài khoản.');
        },
        error: (err) => {
          this.savingStatus = false;
          this.statusModalError = toUiError(
            this.apiError.normalize(err, 'Không thể đổi trạng thái tài khoản.')
          );
        }
      });
  }

  getFullName(user: UserAccountResponse): string {
    const joined = [user.first_name, user.last_name].filter(Boolean).join(' ').trim();
    return joined || 'Chưa cập nhật họ tên';
  }

  getRoleLabel(role: string): string {
    switch ((role || '').toUpperCase()) {
      case 'ROLE_ADMIN':
        return 'Quản trị viên';
      case 'ROLE_USER':
        return 'Nhân viên';
      default:
        return role;
    }
  }

  getStatusLabel(status: AccountStatus): string {
    switch (status) {
      case 'ACTIVE':
        return 'Đang hoạt động';
      case 'INACTIVE':
        return 'Tạm ngưng';
      case 'SUSPENDED':
        return 'Đã khóa';
      default:
        return 'Vô hiệu hóa';
    }
  }

  getStatusBadgeClass(status: AccountStatus): string {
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

  openCreateUserModal(): void {
    this.createModalError = emptyUiError();
    if (this.availableRoles.length === 0) {
      this.loadAvailableRoles();
    }
    this.newUserForm = {
      username: '',
      full_name: '',
      email: '',
      phone_number: '',
      role_code: 'ROLE_USER',
      password: this.generateSecurePassword()
    };
    this.createModalOpen = true;
  }

  closeCreateUserModal(): void {
    this.createModalOpen = false;
    this.createModalError = emptyUiError();
  }

  regenerateAutoPassword(): void {
    this.newUserForm.password = this.generateSecurePassword();
  }

  copyAutoPassword(): void {
    if (!this.newUserForm.password) {
      return;
    }
    navigator.clipboard?.writeText(this.newUserForm.password).then(() => {
      this.toastr.success('Đã sao chép mật khẩu tự tạo.');
    });
  }

  submitCreateUser(): void {
    const username = this.newUserForm.username.trim();
    const fullName = this.newUserForm.full_name.trim();
    const email = this.newUserForm.email.trim();
    const phone = this.newUserForm.phone_number.trim();
    const password = this.newUserForm.password;

    if (username.length < 3) {
      this.createModalError = { title: 'Thiếu thông tin', message: 'Tên đăng nhập tối thiểu 3 ký tự.', fieldErrors: [] };
      return;
    }
    if (!fullName) {
      this.createModalError = { title: 'Thiếu thông tin', message: 'Vui lòng nhập họ và tên nhân viên.', fieldErrors: [] };
      return;
    }
    if (!email || !email.includes('@')) {
      this.createModalError = { title: 'Email chưa hợp lệ', message: 'Vui lòng nhập địa chỉ email hợp lệ.', fieldErrors: [] };
      return;
    }

    const selectedRoleCode = this.newUserForm.role_code || 'ROLE_USER';

    this.creatingUser = true;
    this.createModalError = emptyUiError();
    this.authService
      .register({
        username,
        password,
        confirm_password: password,
        full_name: fullName,
        email,
        phone_number: phone || undefined
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          if (selectedRoleCode === 'ROLE_USER') {
            this.finishCreateUserSuccess(username, password, selectedRoleCode);
            return;
          }
          this.assignRoleToNewlyCreatedUser(username, password, selectedRoleCode);
        },
        error: (err) => {
          this.creatingUser = false;
          this.createModalError = toUiError(
            this.apiError.normalize(err, 'Không thể tạo tài khoản người dùng mới.')
          );
        }
      });
  }

  private assignRoleToNewlyCreatedUser(username: string, password: string, roleCode: string): void {
    this.userService
      .getUsers(0, 50)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const created = (res.data?.content || []).find(
            (u) => u.username.toLowerCase() === username.toLowerCase()
          );
          if (!created) {
            this.finishCreateUserSuccess(username, password, 'ROLE_USER');
            return;
          }
          this.userService
            .assignRoles(created.id, { role_codes: [roleCode] })
            .pipe(takeUntil(this.destroy$))
            .subscribe({
              next: () => this.finishCreateUserSuccess(username, password, roleCode),
              error: () => {
                this.finishCreateUserSuccess(username, password, 'ROLE_USER');
                this.toastr.warning('Đã tạo tài khoản nhưng chưa gán được vai trò, vui lòng gán lại ở bảng.');
              }
            });
        },
        error: () => this.finishCreateUserSuccess(username, password, 'ROLE_USER')
      });
  }

  private finishCreateUserSuccess(username: string, password: string, roleCode: string): void {
    this.creatingUser = false;
    this.createModalOpen = false;
    this.toastr.success(
      `Đã tạo tài khoản "${username}" (${this.getRoleLabel(roleCode)}) — Mật khẩu: ${password}`
    );
    this.loadUsers();
  }

  private generateSecurePassword(): string {
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnpqrstuvwxyz';
    const digits = '23456789';
    const pick = (pool: string) => pool[Math.floor(Math.random() * pool.length)];
    return (
      'Voie@' +
      pick(upper) +
      pick(lower) +
      pick(digits) +
      pick(digits) +
      pick(lower) +
      pick(digits)
    );
  }

  private loadAvailableRoles(): void {
    this.rbacService
      .getRoles()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.availableRoles = res.data || [];
        },
        error: () => {
          this.availableRoles = [];
        }
      });
  }
}
