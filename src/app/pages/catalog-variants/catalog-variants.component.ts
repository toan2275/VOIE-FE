import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { UpsertVariantRequest } from '../../dto/request/Catalog/VariantRequest';
import {
  ColorResponse,
  ProductResponse,
  SizeResponse
} from '../../dto/response/Catalog/CatalogResponse';
import { ProductVariantResponse } from '../../dto/response/Catalog/VariantResponse';
import { FieldError } from '../../dto/response/FieldError';
import { buildVariantSku, normalizeLookup } from '../../helper/catalog-utils';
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
  loadingCatalog = false;
  loadingVariants = false;
  pageErrorTitle = '';
  pageErrorMessage = '';

  products: ProductResponse[] = [];
  canonicalColors: ColorResponse[] = [];
  canonicalSizes: SizeResponse[] = [];
  skuSearch = '';

  selectedSku = '';
  variants: ProductVariantResponse[] = [];

  // Modal state
  variantModalOpen = false;
  editingVariantSku: string | null = null;
  savingVariant = false;
  formErrorTitle = '';
  formErrorMessage = '';
  formFieldErrors: FieldError[] = [];
  variantForm: FormGroup;

  // Delete confirmation modal state
  deleteModalOpen = false;
  deletingVariantTarget: ProductVariantResponse | null = null;
  deletingVariant = false;
  deleteErrorTitle = '';
  deleteErrorMessage = '';

  private colorNameMap = new Map<string, string>();
  private readonly destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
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
    return min === max
      ? this.formatVnd(min)
      : `${this.formatVnd(min)} – ${this.formatVnd(max)}`;
  }

  selectSku(sku: string): void {
    if (!sku) {
      return;
    }
    this.selectedSku = sku;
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
    if (stock <= 5) {
      return 'badge-warning';
    }
    return 'badge-success';
  }

  getStockStatusText(stock: number): string {
    if (stock <= 0) {
      return 'Hết hàng';
    }
    if (stock <= 5) {
      return 'Sắp hết';
    }
    return 'Còn hàng';
  }

  formatVnd(amount: number): string {
    return new Intl.NumberFormat('vi-VN').format(amount ?? 0) + ' ₫';
  }

  // ─── Modal Handling ────────────────────────────────────────

  openCreateVariantModal(): void {
    if (!this.selectedSku) {
      this.toastr.warning('Chưa chọn sản phẩm', 'Vui lòng chọn một mã SKU trước khi tạo biến thể.');
      return;
    }
    this.editingVariantSku = null;
    this.clearFormErrors();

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
    this.clearFormErrors();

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
    if (this.savingVariant) {
      return;
    }
    this.variantModalOpen = false;
  }

  onColorOrSizeChange(): void {
    if (this.editingVariantSku) {
      return;
    }
    const colorCode = this.variantForm.get('color_code')?.value || '';
    const sizeCode = this.variantForm.get('size_code')?.value || '';
    const suggested = buildVariantSku(this.selectedSku, colorCode, sizeCode);
    this.variantForm.get('variant_sku')?.setValue(suggested, { emitEvent: false });
  }

  submitVariant(): void {
    this.clearFormErrors();
    if (this.variantForm.invalid) {
      this.variantForm.markAllAsTouched();
      this.formErrorTitle = 'Dữ liệu chưa hợp lệ';
      this.formErrorMessage = 'Vui lòng kiểm tra lại các trường bắt buộc, giá bán và số lượng tồn kho (>= 0).';
      return;
    }

    const raw = this.variantForm.getRawValue();
    const payload: UpsertVariantRequest = {
      product_sku: this.selectedSku,
      variant_sku: (raw.variant_sku || '').trim().toUpperCase(),
      color_code: (raw.color_code || '').trim().toUpperCase(),
      size_code: (raw.size_code || '').trim().toUpperCase(),
      price_vnd: Number(raw.price_vnd),
      stock_quantity: Number(raw.stock_quantity),
      image_url: (raw.image_url || '').trim() || undefined,
      active: Boolean(raw.active)
    };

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
            'Lưu biến thể thành công',
            res.message || `Đã lưu biến thể ${payload.variant_sku}.`
          );
        },
        error: (err) => {
          this.savingVariant = false;
          const normalized = this.apiError.normalize(err, 'Không thể lưu biến thể sản phẩm.');
          this.formErrorTitle = normalized.title;
          this.formErrorMessage = normalized.message;
          this.formFieldErrors = normalized.fieldErrors;
          this.toastr.error(normalized.title, normalized.message);
        }
      });
  }

  // ─── Delete Variant Modal ──────────────────────────────────

  openDeleteVariantModal(variant: ProductVariantResponse): void {
    this.deletingVariantTarget = variant;
    this.deleteErrorTitle = '';
    this.deleteErrorMessage = '';
    this.deleteModalOpen = true;
  }

  closeDeleteVariantModal(): void {
    if (this.deletingVariant) {
      return;
    }
    this.deleteModalOpen = false;
    this.deletingVariantTarget = null;
  }

  confirmDeleteVariant(): void {
    if (!this.deletingVariantTarget?.id) {
      return;
    }
    const target = this.deletingVariantTarget;
    this.deletingVariant = true;
    this.deleteErrorTitle = '';
    this.deleteErrorMessage = '';

    this.variantService
      .deleteVariant(target.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.deletingVariant = false;
          this.deleteModalOpen = false;
          this.deletingVariantTarget = null;
          this.loadVariantsForSelectedSku();
          this.toastr.success(
            'Đã xóa biến thể',
            res.message || `Đã xóa biến thể ${target.variant_sku}.`
          );
        },
        error: (err) => {
          this.deletingVariant = false;
          const normalized = this.apiError.normalize(err, 'Không thể xóa biến thể sản phẩm.');
          this.deleteErrorTitle = normalized.title;
          this.deleteErrorMessage = normalized.message;
          this.toastr.error(normalized.title, normalized.message);
        }
      });
  }

  // ─── Data Loading ──────────────────────────────────────────

  private loadCatalogMetadata(initialSku: string): void {
    this.loadingCatalog = true;
    this.pageErrorTitle = '';
    this.pageErrorMessage = '';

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
          const normalized = this.apiError.normalize(err, 'Không thể tải danh mục sản phẩm và thuộc tính.');
          this.pageErrorTitle = normalized.title;
          this.pageErrorMessage = normalized.message;
        }
      });
  }

  private loadVariantsForSelectedSku(): void {
    if (!this.selectedSku) {
      return;
    }
    this.loadingVariants = true;
    this.pageErrorTitle = '';
    this.pageErrorMessage = '';

    this.variantService
      .getVariantsBySku(this.selectedSku)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.loadingVariants = false;
          this.variants = res.data ?? [];
        },
        error: (err) => {
          this.loadingVariants = false;
          this.variants = [];
          const normalized = this.apiError.normalize(err, `Không thể tải biến thể cho mã SKU ${this.selectedSku}.`);
          this.pageErrorTitle = normalized.title;
          this.pageErrorMessage = normalized.message;
        }
      });
  }

  private clearFormErrors(): void {
    this.formErrorTitle = '';
    this.formErrorMessage = '';
    this.formFieldErrors = [];
  }
}
