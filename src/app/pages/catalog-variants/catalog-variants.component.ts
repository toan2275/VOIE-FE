import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { UpsertVariantRequest } from '../../dto/request/Catalog/VariantRequest';
import { ColorResponse, ProductResponse, SizeResponse } from '../../dto/response/Catalog/CatalogResponse';
import { ProductVariantResponse } from '../../dto/response/Catalog/VariantResponse';
import {
  CATALOG_PAGE_SIZE_OPTIONS,
  PageState,
  UiErrorState,
  buildVariantSku,
  clampPage,
  createPageState,
  emptyUiError,
  formatVnd,
  normalizeLookup,
  paginateItems,
  toUiError
} from '../../helper/catalog-utils';
import { AuthService } from '../../service/AuthService/auth-service.service';
import { CatalogService } from '../../service/CatalogService/catalog.service';
import { CatalogVariantService } from '../../service/CatalogVariantService/catalog-variant.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';

@Component({
  selector: 'app-catalog-variants',
  templateUrl: './catalog-variants.component.html',
  styleUrls: ['./catalog-variants.component.css']
})
export class CatalogVariantsComponent implements OnInit, OnDestroy {
  readonly formatCurrency = formatVnd;

  loadingCatalog = false;
  loadingVariants = false;
  pageError: UiErrorState = emptyUiError();

  products: ProductResponse[] = [];
  canonicalColors: ColorResponse[] = [];
  canonicalSizes: SizeResponse[] = [];
  skuSearch = '';
  canUpdateCatalog = false;

  selectedSku = '';
  variants: ProductVariantResponse[] = [];
  readonly pageSizeOptions = CATALOG_PAGE_SIZE_OPTIONS;
  variantPagination: PageState = createPageState();

  // Create / Edit modal
  variantModalOpen = false;
  editingVariantSku: string | null = null;
  savingVariant = false;
  formError: UiErrorState = emptyUiError();
  variantForm: FormGroup;

  // Status toggle confirmation modal (soft-delete / reactivate)
  statusModalOpen = false;
  statusTargetVariant: ProductVariantResponse | null = null;
  statusTargetNextActive = false;
  togglingStatus = false;
  statusError: UiErrorState = emptyUiError();

  // Paused duplicate confirmation modal
  pausedDuplicateModalOpen = false;
  pausedDuplicateTarget: ProductVariantResponse | null = null;
  pendingCreatePayload: UpsertVariantRequest | null = null;
  resolvingPausedDuplicate = false;

  private colorNameMap = new Map<string, string>();
  private readonly destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private catalogService: CatalogService,
    private variantService: CatalogVariantService,
    private apiError: ApiErrorService,
    private toastr: ToastrService
  ) {
    this.variantForm = this.fb.group({
      variant_sku: [{ value: '', disabled: true }],
      color_code: ['', [Validators.required]],
      size_code: ['', [Validators.required]],
      price_vnd: [159000, [Validators.required, Validators.min(0)]],
      stock_quantity: [10, [Validators.required, Validators.min(0)]],
      image_url: ['', [Validators.maxLength(500)]],
      active: [true]
    });
  }

  ngOnInit(): void {
    this.authService.authState$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.canUpdateCatalog = this.authService.hasAnyPermission(['PERM_CATALOG_UPDATE']);
      });

    const requestedSku = this.route.snapshot.queryParamMap.get('sku')?.trim().toUpperCase() || '';
    this.loadCatalogMetadata(requestedSku);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get selectedProduct(): ProductResponse | undefined {
    return this.products.find((p) => p.sku === this.selectedSku);
  }

  get filteredProducts(): ProductResponse[] {
    const q = normalizeLookup(this.skuSearch);
    if (!q) {
      return this.products;
    }
    return this.products.filter(
      (p) =>
        normalizeLookup(p.sku).includes(q) ||
        normalizeLookup(p.name).includes(q) ||
        normalizeLookup(p.category_code).includes(q)
    );
  }

  get totalStock(): number {
    return this.variants.reduce((sum, v) => sum + (v.stock_quantity ?? 0), 0);
  }

  get outOfStockCount(): number {
    return this.variants.filter((v) => (v.stock_quantity ?? 0) <= 0).length;
  }

  get lowStockCount(): number {
    return this.variants.filter((v) => v.stock_quantity > 0 && v.stock_quantity <= 5).length;
  }

  get priceRangeLabel(): string {
    if (this.variants.length === 0) {
      return '—';
    }
    const prices = this.variants.map((v) => v.price_vnd ?? 0);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return min === max ? formatVnd(min) : `${formatVnd(min)} – ${formatVnd(max)}`;
  }

  get pagedVariants(): ProductVariantResponse[] {
    return paginateItems(this.variants, this.variantPagination.page, this.variantPagination.pageSize);
  }

  onVariantPageChange(page: number): void {
    this.variantPagination.page = clampPage(page, this.variants.length, this.variantPagination.pageSize);
  }

  onVariantPageSizeChange(size: number): void {
    this.variantPagination.pageSize = size;
    this.variantPagination.page = 0;
  }

  selectSku(sku: string): void {
    if (!sku) {
      return;
    }
    this.selectedSku = sku;
    this.variantPagination.page = 0;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { sku },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
    this.loadVariantsForSelectedSku();
  }

  reloadCurrentVariants(): void {
    if (this.selectedSku) {
      this.loadVariantsForSelectedSku();
    } else {
      this.loadCatalogMetadata('');
    }
  }

  getColorDisplay(colorCode: string): string {
    const name = this.colorNameMap.get((colorCode || '').toUpperCase());
    return name ? `${name} (${colorCode})` : colorCode;
  }

  getStockBadgeClass(stock: number): string {
    if (stock <= 0) {
      return 'badge-danger';
    }
    return stock <= 5 ? 'badge-warning' : 'badge-success';
  }

  getStockStatusText(stock: number): string {
    if (stock <= 0) {
      return 'Hết hàng';
    }
    return stock <= 5 ? 'Sắp hết' : 'Còn hàng';
  }

  // ─── Create / Edit Modal ───────────────────────────────────

  openCreateVariantModal(): void {
    if (!this.selectedSku) {
      this.toastr.warning('Chưa chọn sản phẩm', 'Vui lòng chọn một mã SKU trước khi tạo phân loại.');
      return;
    }
    this.editingVariantSku = null;
    this.formError = emptyUiError();

    const defaultColor = this.canonicalColors[0]?.code ?? '';
    const defaultSize = this.canonicalSizes[0]?.code ?? '';
    const defaultPrice = this.variants[0]?.price_vnd ?? 159000;

    this.variantForm.reset({
      variant_sku: buildVariantSku(this.selectedSku, defaultColor, defaultSize),
      color_code: defaultColor,
      size_code: defaultSize,
      price_vnd: defaultPrice,
      stock_quantity: 20,
      image_url: '',
      active: true
    });
    this.variantForm.get('variant_sku')?.disable();
    this.variantModalOpen = true;
  }

  openEditVariantModal(variant: ProductVariantResponse): void {
    this.editingVariantSku = variant.variant_sku;
    this.formError = emptyUiError();

    this.variantForm.reset({
      variant_sku: variant.variant_sku,
      color_code: variant.color_code,
      size_code: variant.size_code,
      price_vnd: variant.price_vnd,
      stock_quantity: variant.stock_quantity,
      image_url: variant.image_url || '',
      active: Boolean(variant.active)
    });
    this.variantForm.get('variant_sku')?.disable();
    this.variantModalOpen = true;
  }

  closeVariantModal(): void {
    if (!this.savingVariant && !this.resolvingPausedDuplicate) {
      this.variantModalOpen = false;
    }
  }

  onColorOrSizeChange(): void {
    if (this.editingVariantSku) {
      return;
    }
    const colorCode = this.variantForm.get('color_code')?.value || '';
    const sizeCode = this.variantForm.get('size_code')?.value || '';
    this.variantForm
      .get('variant_sku')
      ?.setValue(buildVariantSku(this.selectedSku, colorCode, sizeCode), { emitEvent: false });
  }

  submitVariant(): void {
    this.formError = emptyUiError();
    if (this.variantForm.invalid) {
      this.variantForm.markAllAsTouched();
      this.formError = {
        title: 'Dữ liệu chưa hợp lệ',
        message: 'Vui lòng kiểm tra lại các trường bắt buộc, giá bán và số lượng tồn kho (>= 0).',
        fieldErrors: []
      };
      return;
    }

    const raw = this.variantForm.getRawValue();
    const isCreateMode = !this.editingVariantSku;
    const payload: UpsertVariantRequest = {
      product_sku: this.selectedSku,
      variant_sku: (raw.variant_sku || '').trim().toUpperCase(),
      color_code: (raw.color_code || '').trim().toUpperCase(),
      size_code: (raw.size_code || '').trim().toUpperCase(),
      price_vnd: Number(raw.price_vnd),
      stock_quantity: Number(raw.stock_quantity),
      image_url: (raw.image_url || '').trim() || undefined,
      active: Boolean(raw.active),
      create_only: isCreateMode
    };

    if (isCreateMode) {
      const existing = this.findMatchingVariant(payload.color_code, payload.size_code, payload.variant_sku);
      if (existing) {
        if (!existing.active) {
          this.openPausedDuplicatePrompt(existing, payload);
          return;
        }
        this.formError = {
          title: 'Phân loại đã tồn tại',
          message: `Phân loại '${existing.variant_sku}' hiện đang mở bán. Vui lòng dùng chức năng Sửa để cập nhật giá hoặc tồn kho.`,
          fieldErrors: []
        };
        return;
      }
    }

    this.savingVariant = true;
    this.variantService
      .upsertVariant(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.savingVariant = false;
          this.variantModalOpen = false;
          this.loadVariantsForSelectedSku();
          this.toastr.success(
            'Lưu phân loại thành công',
            res.message || `Đã lưu phân loại ${payload.variant_sku}.`
          );
        },
        error: (err) => {
          this.savingVariant = false;
          const normalized = this.apiError.normalize(err, 'Không thể lưu phân loại sản phẩm.');
          if (isCreateMode && normalized.code === 'VAR_004') {
            const matched = this.findMatchingVariant(payload.color_code, payload.size_code, payload.variant_sku);
            this.openPausedDuplicatePrompt(matched ?? this.buildFallbackTarget(payload), payload);
            return;
          }
          this.formError = toUiError(normalized);
          this.toastr.error(normalized.title, normalized.message);
        }
      });
  }

  // ─── Paused Duplicate Confirmation Modal ───────────────────

  closePausedDuplicateModal(): void {
    if (!this.resolvingPausedDuplicate) {
      this.pausedDuplicateModalOpen = false;
      this.pausedDuplicateTarget = null;
      this.pendingCreatePayload = null;
    }
  }

  confirmPausedDuplicate(reactivate: boolean): void {
    if (!this.pendingCreatePayload) {
      return;
    }
    const payload: UpsertVariantRequest = {
      ...this.pendingCreatePayload,
      active: reactivate,
      create_only: false
    };

    this.resolvingPausedDuplicate = true;
    this.variantService
      .upsertVariant(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.resolvingPausedDuplicate = false;
          this.pausedDuplicateModalOpen = false;
          this.variantModalOpen = false;
          this.pausedDuplicateTarget = null;
          this.pendingCreatePayload = null;
          this.loadVariantsForSelectedSku();
          this.toastr.success(
            reactivate ? 'Đã mở bán lại phân loại' : 'Đã cập nhật giá & tồn kho',
            reactivate
              ? `Phân loại ${payload.variant_sku} đã được mở bán trở lại.`
              : `Đã cập nhật phân loại ${payload.variant_sku} (vẫn giữ trạng thái tạm ngưng).`
          );
        },
        error: (err) => {
          this.resolvingPausedDuplicate = false;
          const normalized = this.apiError.normalize(err, 'Không thể cập nhật phân loại sản phẩm.');
          this.pausedDuplicateModalOpen = false;
          this.formError = toUiError(normalized);
          this.toastr.error(normalized.title, normalized.message);
        }
      });
  }

  // ─── Status Toggle Modal ───────────────────────────────────

  openToggleStatusModal(variant: ProductVariantResponse): void {
    this.statusTargetVariant = variant;
    this.statusTargetNextActive = !variant.active;
    this.statusError = emptyUiError();
    this.statusModalOpen = true;
  }

  closeStatusModal(): void {
    if (!this.togglingStatus) {
      this.statusModalOpen = false;
      this.statusTargetVariant = null;
    }
  }

  confirmToggleStatus(): void {
    if (!this.statusTargetVariant?.id) {
      return;
    }
    const target = this.statusTargetVariant;
    const nextActive = this.statusTargetNextActive;
    this.togglingStatus = true;
    this.statusError = emptyUiError();

    this.variantService
      .updateVariantStatus(target.id, nextActive)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.togglingStatus = false;
          this.statusModalOpen = false;
          this.statusTargetVariant = null;
          this.loadVariantsForSelectedSku();
          this.toastr.success(
            nextActive ? 'Đã mở bán lại phân loại' : 'Đã tạm ngưng phân loại',
            res.message || `Đã cập nhật trạng thái cho ${target.variant_sku}.`
          );
        },
        error: (err) => {
          this.togglingStatus = false;
          const normalized = this.apiError.normalize(err, 'Không thể cập nhật trạng thái phân loại.');
          this.statusError = toUiError(normalized);
          this.toastr.error(normalized.title, normalized.message);
        }
      });
  }

  // ─── Data Loading & Helpers ────────────────────────────────

  private loadCatalogMetadata(initialSku: string): void {
    this.loadingCatalog = true;
    this.pageError = emptyUiError();

    this.catalogService
      .getOverview()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.loadingCatalog = false;
          const overview = res.data;
          this.products = overview?.products ?? [];
          const allColors = overview?.colors ?? [];
          const allSizes = overview?.sizes ?? [];

          this.colorNameMap.clear();
          allColors.forEach((c) => this.colorNameMap.set(c.code.toUpperCase(), c.name));

          this.canonicalColors = allColors.filter((c) => !c.ambiguous);
          this.canonicalSizes = allSizes.filter((s) => !s.ambiguous);

          if (initialSku && this.products.some((p) => p.sku === initialSku)) {
            this.selectedSku = initialSku;
          } else if (this.products.length > 0) {
            this.selectedSku = this.products[0].sku;
          }

          if (this.selectedSku) {
            this.loadVariantsForSelectedSku();
          }
        },
        error: (err) => {
          this.loadingCatalog = false;
          this.pageError = toUiError(
            this.apiError.normalize(err, 'Không thể tải danh mục sản phẩm và thuộc tính.')
          );
        }
      });
  }

  private loadVariantsForSelectedSku(): void {
    if (!this.selectedSku) {
      return;
    }
    this.loadingVariants = true;
    this.pageError = emptyUiError();

    this.variantService
      .getVariantsBySku(this.selectedSku)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.loadingVariants = false;
          this.variants = res.data ?? [];
          this.variantPagination.page = clampPage(
            this.variantPagination.page,
            this.variants.length,
            this.variantPagination.pageSize
          );
        },
        error: (err) => {
          this.loadingVariants = false;
          this.variants = [];
          this.pageError = toUiError(
            this.apiError.normalize(err, `Không thể tải phân loại cho mã SKU ${this.selectedSku}.`)
          );
        }
      });
  }

  private findMatchingVariant(
    colorCode: string,
    sizeCode: string,
    variantSku: string
  ): ProductVariantResponse | undefined {
    const upperColor = (colorCode || '').toUpperCase();
    const upperSize = (sizeCode || '').toUpperCase();
    const upperSku = (variantSku || '').toUpperCase();
    return this.variants.find(
      (v) =>
        (v.color_code?.toUpperCase() === upperColor && v.size_code?.toUpperCase() === upperSize) ||
        v.variant_sku?.toUpperCase() === upperSku
    );
  }

  private openPausedDuplicatePrompt(target: ProductVariantResponse, payload: UpsertVariantRequest): void {
    this.pausedDuplicateTarget = target;
    this.pendingCreatePayload = payload;
    this.pausedDuplicateModalOpen = true;
  }

  private buildFallbackTarget(payload: UpsertVariantRequest): ProductVariantResponse {
    return {
      id: '',
      product_sku: payload.product_sku,
      product_name: this.selectedProduct?.name ?? null,
      variant_sku: payload.variant_sku,
      color_code: payload.color_code,
      size_code: payload.size_code,
      price_vnd: payload.price_vnd,
      stock_quantity: payload.stock_quantity,
      image_url: payload.image_url ?? null,
      active: false
    };
  }
}
