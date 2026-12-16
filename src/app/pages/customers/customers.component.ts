import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { UpsertCustomerRequest } from '../../dto/request/Customer/CustomerRequest';
import { CustomerResponse } from '../../dto/response/Customer/CustomerResponse';
import {
  CATALOG_PAGE_SIZE_OPTIONS,
  DEFAULT_CATALOG_PAGE_SIZE,
  UiErrorState,
  emptyUiError,
  toUiError
} from '../../helper/catalog-utils';
import {
  CUSTOMER_TIER_OPTIONS,
  getCustomerTierBadgeClass,
  getCustomerTierLabel,
  normalizeCustomerTier
} from '../../helper/customer-tier-utils';
import { AuthService } from '../../service/AuthService/auth-service.service';
import { CustomerService } from '../../service/CustomerService/customer.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';

@Component({
  selector: 'app-customers',
  templateUrl: './customers.component.html',
  styleUrls: ['./customers.component.css']
})
export class CustomersComponent implements OnInit, OnDestroy {
  loading = false;
  errorState: UiErrorState = emptyUiError();
  customers: CustomerResponse[] = [];
  totalElements = 0;
  keyword = '';
  page = 0;
  size = DEFAULT_CATALOG_PAGE_SIZE;
  readonly pageSizeOptions = CATALOG_PAGE_SIZE_OPTIONS;

  canCreateCustomer = false;

  readonly tierOptions = CUSTOMER_TIER_OPTIONS;

  modalOpen = false;
  savingCustomer = false;
  formError: UiErrorState = emptyUiError();
  formModel: UpsertCustomerRequest = {
    full_name: '',
    phone: '',
    email: '',
    default_address: '',
    tier: 'BRONZE',
    note: ''
  };

  private readonly destroy$ = new Subject<void>();

  constructor(
    private customerService: CustomerService,
    private authService: AuthService,
    private apiError: ApiErrorService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.authService.authState$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.canCreateCustomer = this.authService.hasAnyPermission(['PERM_ORDER_CREATE']);
      });
    this.loadCustomers();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadCustomers(): void {
    this.loading = true;
    this.errorState = emptyUiError();

    this.customerService
      .getCustomers(this.keyword.trim(), this.page, this.size)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.loading = false;
          this.customers = res.data?.content || [];
          this.totalElements = res.data?.total_elements || 0;
        },
        error: (err) => {
          this.loading = false;
          this.errorState = toUiError(
            this.apiError.normalize(err, 'Không tải được danh sách khách hàng CRM')
          );
        }
      });
  }

  onSearchSubmit(): void {
    this.page = 0;
    this.loadCustomers();
  }

  onPageChange(nextPage: number): void {
    this.page = nextPage;
    this.loadCustomers();
  }

  onPageSizeChange(nextSize: number): void {
    this.size = nextSize;
    this.page = 0;
    this.loadCustomers();
  }

  openCreateModal(): void {
    this.formError = emptyUiError();
    this.formModel = {
      full_name: '',
      phone: '',
      email: '',
      default_address: '',
      tier: 'BRONZE',
      note: ''
    };
    this.modalOpen = true;
  }

  openEditModal(customer: CustomerResponse): void {
    this.formError = emptyUiError();
    this.formModel = {
      full_name: customer.full_name || '',
      phone: customer.phone,
      email: customer.email || '',
      default_address: customer.default_address || '',
      tier: normalizeCustomerTier(customer.tier),
      note: customer.note || ''
    };
    this.modalOpen = true;
  }

  closeModal(): void {
    this.modalOpen = false;
  }

  submitCustomer(): void {
    if (!this.formModel.phone.trim()) {
      this.toastr.warning('Vui lòng nhập số điện thoại khách hàng.');
      return;
    }

    this.savingCustomer = true;
    this.formError = emptyUiError();

    this.customerService
      .upsertCustomer({
        full_name: this.formModel.full_name?.trim() || undefined,
        phone: this.formModel.phone.trim(),
        email: this.formModel.email?.trim() || undefined,
        default_address: this.formModel.default_address?.trim() || undefined,
        tier: this.formModel.tier || 'BRONZE',
        note: this.formModel.note?.trim() || undefined
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.savingCustomer = false;
          this.modalOpen = false;
          this.toastr.success('Đã lưu hồ sơ khách hàng CRM.');
          this.loadCustomers();
        },
        error: (err) => {
          this.savingCustomer = false;
          this.formError = toUiError(this.apiError.normalize(err, 'Không lưu được hồ sơ khách hàng'));
        }
      });
  }

  getTierBadgeClass(tier: string): string {
    return getCustomerTierBadgeClass(tier);
  }

  getTierLabel(tier: string): string {
    return getCustomerTierLabel(tier);
  }
}
