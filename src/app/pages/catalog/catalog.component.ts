import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';
import {
  UpsertColorRequest,
  UpsertProductRequest
} from '../../dto/request/Catalog/CatalogRequest';
import {
  CatalogOverviewResponse,
  CategoryResponse,
  ColorResponse,
  ProductResponse,
  SizeResponse
} from '../../dto/response/Catalog/CatalogResponse';
import { FieldError } from '../../dto/response/FieldError';
import {
  collectCategorySuggestedAliases,
  computeNextProductSku,
  deduplicateAliases,
  hasAlias,
  normalizeLookup,
  parseAliasTokens
} from '../../helper/catalog-utils';
import { CatalogService } from '../../service/CatalogService/catalog.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';

type CatalogTab = 'products' | 'categories' | 'colors' | 'sizes';
type ConfirmModalTarget = 'product-pause' | 'product-activate' | 'color';

@Component({
  selector: 'app-catalog',
  templateUrl: './catalog.component.html',
  styleUrls: ['./catalog.component.css']
})
export class CatalogComponent implements OnInit, OnDestroy {
  activeTab: CatalogTab = 'products';

  loadingOverview = false;
  loadingProducts = false;
  pageErrorTitle = '';
  pageErrorMessage = '';

  categories: CategoryResponse[] = [];
  overviewProducts: ProductResponse[] = [];
  allProductsCount = 0;
  colors: ColorResponse[] = [];
  sizes: SizeResponse[] = [];

  products: ProductResponse[] = [];
  selectedCategoryCode = '';
  selectedStatus: '' | 'true' | 'false' = '';
  searchKeyword = '';
  currentPage = 0;
  readonly pageSize = 20;
  totalElements = 0;
  totalPages = 1;

  // Product modal state
  productModalOpen = false;
  editingProductSku: string | null = null;
  savingProduct = false;
  productFormErrorTitle = '';
  productFormErrorMessage = '';
  productFieldErrors: FieldError[] = [];
  productForm: FormGroup;
  selectedProductAliases: string[] = [];
  suggestedCategoryAliases: string[] = [];
  customAliasInput = '';

  // Color modal state
  colorModalOpen = false;
  editingColorCode: string | null = null;
  savingColor = false;
  colorFormErrorTitle = '';
  colorFormErrorMessage = '';
  colorFieldErrors: FieldError[] = [];
  colorForm: FormGroup;

  // Status / delete confirmation modal state
  deleteModalOpen = false;
  deleteTargetType: ConfirmModalTarget | null = null;
  deleteTargetCode = '';
  deleteTargetLabel = '';
  deletingItem = false;
  deleteErrorTitle = '';
  deleteErrorMessage = '';

  private readonly searchInput$ = new Subject<string>();
  private readonly destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private catalogService: CatalogService,
    private apiError: ApiErrorService,
    private toastr: ToastrService,
    private router: Router
  ) {
    this.productForm = this.fb.group({
      sku: [{ value: '', disabled: true }],
      category_id: ['', [Validators.required]],
      name: ['', [Validators.required, Validators.maxLength(150)]]
    });

    this.colorForm = this.fb.group({
      code: ['', [Validators.required, Validators.maxLength(30)]],
      name: ['', [Validators.required, Validators.maxLength(100)]],
      aliasesText: [''],
      ambiguous: [false],
      reason: ['', [Validators.maxLength(255)]]
    });
  }

  ngOnInit(): void {
    this.searchInput$
      .pipe(debounceTime(280), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((keyword) => {
        this.searchKeyword = keyword;
        this.currentPage = 0;
        this.loadProducts();
      });

    this.loadOverview();
    this.loadProducts();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get canonicalColorCount(): number {
    return this.colors.filter((c) => !c.ambiguous).length;
  }

  get ambiguousColorCount(): number {
    return this.colors.filter((c) => c.ambiguous).length;
  }

  get canonicalSizeCount(): number {
    return this.sizes.filter((s) => !s.ambiguous).length;
  }

  get ambiguousSizeCount(): number {
    return this.sizes.filter((s) => s.ambiguous).length;
  }

  setTab(tab: CatalogTab): void {
    this.activeTab = tab;
  }

  reloadAll(): void {
    this.loadOverview();
    this.loadProducts();
  }

  onSearchInput(value: string): void {
    this.searchInput$.next(value);
  }

  onCategoryFilterChange(categoryCode: string): void {
    this.selectedCategoryCode = categoryCode;
    this.currentPage = 0;
    this.loadProducts();
  }

  onStatusFilterChange(status: '' | 'true' | 'false'): void {
    this.selectedStatus = status;
    this.currentPage = 0;
    this.loadProducts();
  }

  clearFilters(): void {
    this.selectedCategoryCode = '';
    this.selectedStatus = '';
    this.searchKeyword = '';
    this.currentPage = 0;
    this.loadProducts();
  }

  goToPage(page: number): void {
    if (page < 0 || page >= this.totalPages || page === this.currentPage) {
      return;
    }
    this.currentPage = page;
    this.loadProducts();
  }

  openVariants(sku: string): void {
    this.router.navigate(['/catalog-variants'], { queryParams: { sku } });
  }

  // ─── Product Modal & Alias Picker ──────────────────────────

  openCreateProductModal(): void {
    this.editingProductSku = null;
    this.clearProductFormErrors();
    const defaultCategory = this.categories[0]?.category_code ?? '';
    const instantSku = computeNextProductSku(defaultCategory, this.getAllKnownProducts());

    this.productForm.reset({
      sku: instantSku,
      category_id: defaultCategory,
      name: ''
    });
    this.productForm.get('sku')?.disable();
    this.selectedProductAliases = [];
    this.customAliasInput = '';
    this.refreshCategorySuggestedAliases(defaultCategory);
    this.productModalOpen = true;

    if (defaultCategory) {
      this.syncNextProductSkuFromServer(defaultCategory);
    }
  }

  openEditProductModal(product: ProductResponse): void {
    this.editingProductSku = product.sku;
    this.clearProductFormErrors();

    this.productForm.reset({
      sku: product.sku,
      category_id: product.category_code,
      name: product.name
    });
    this.productForm.get('sku')?.disable();
    this.selectedProductAliases = deduplicateAliases(product.aliases);
    this.customAliasInput = '';
    this.refreshCategorySuggestedAliases(product.category_code);
    this.productModalOpen = true;
  }

  closeProductModal(): void {
    if (this.savingProduct) {
      return;
    }
    this.productModalOpen = false;
  }

  onProductCategoryChange(categoryCode: string): void {
    this.refreshCategorySuggestedAliases(categoryCode);
    if (this.editingProductSku) {
      return;
    }
    const instantSku = computeNextProductSku(categoryCode, this.getAllKnownProducts());
    this.productForm.get('sku')?.setValue(instantSku);
    this.syncNextProductSkuFromServer(categoryCode);
  }

  isAliasSelected(alias: string): boolean {
    return hasAlias(this.selectedProductAliases, alias);
  }

  toggleSuggestedAlias(alias: string): void {
    if (this.isAliasSelected(alias)) {
      this.removeSelectedAlias(alias);
    } else {
      this.selectedProductAliases = deduplicateAliases([...this.selectedProductAliases, alias]);
    }
  }

  removeSelectedAlias(alias: string): void {
    const targetKey = normalizeLookup(alias);
    this.selectedProductAliases = this.selectedProductAliases.filter(
      (item) => normalizeLookup(item) !== targetKey
    );
  }

  onAliasKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      this.addCustomAliases();
    }
  }

  addCustomAliases(): void {
    const incoming = parseAliasTokens(this.customAliasInput);
    if (incoming.length === 0) {
      this.customAliasInput = '';
      return;
    }
    this.selectedProductAliases = deduplicateAliases([...this.selectedProductAliases, ...incoming]);
    this.customAliasInput = '';
  }

  submitProduct(): void {
    this.clearProductFormErrors();
    this.addCustomAliases();

    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      this.productFormErrorTitle = 'Dữ liệu chưa đầy đủ';
      this.productFormErrorMessage = 'Vui lòng điền đầy đủ các trường bắt buộc được đánh dấu đỏ.';
      return;
    }

    const raw = this.productForm.getRawValue();
    const payload: UpsertProductRequest = {
      sku: this.editingProductSku ? this.editingProductSku : undefined,
      category_id: (raw.category_id || '').trim(),
      name: (raw.name || '').trim(),
      aliases: deduplicateAliases(this.selectedProductAliases)
    };

    this.savingProduct = true;
    const request$ = this.editingProductSku
      ? this.catalogService.updateProductBySku(this.editingProductSku, payload)
      : this.catalogService.upsertProduct(payload);

    request$.pipe(takeUntil(this.destroy$)).subscribe({
      next: (res) => {
        this.savingProduct = false;
        if (res.data) {
          this.applyOverview(res.data);
        }
        const savedSku = (res.data?.saved as ProductResponse | undefined)?.sku || this.editingProductSku || '';
        this.productModalOpen = false;
        this.loadProducts();
        this.toastr.success(
          'Lưu sản phẩm thành công',
          savedSku ? `Đã lưu sản phẩm mã ${savedSku} vào danh mục.` : (res.message || 'Đã cập nhật sản phẩm.')
        );
      },
      error: (err) => {
        this.savingProduct = false;
        const normalized = this.apiError.normalize(err, 'Không thể lưu sản phẩm vào danh mục.');
        this.productFormErrorTitle = normalized.title;
        this.productFormErrorMessage = normalized.message;
        this.productFieldErrors = normalized.fieldErrors;
        this.toastr.error(normalized.title, normalized.message);
      }
    });
  }

  // ─── Color Modal ───────────────────────────────────────────

  openCreateColorModal(): void {
    this.editingColorCode = null;
    this.clearColorFormErrors();
    this.colorForm.reset({
      code: '',
      name: '',
      aliasesText: '',
      ambiguous: false,
      reason: ''
    });
    this.colorForm.get('code')?.enable();
    this.colorModalOpen = true;
  }

  openEditColorModal(color: ColorResponse): void {
    this.editingColorCode = color.code;
    this.clearColorFormErrors();
    this.colorForm.reset({
      code: color.code,
      name: color.name,
      aliasesText: (color.aliases || []).join(', '),
      ambiguous: Boolean(color.ambiguous),
      reason: color.reason || ''
    });
    this.colorForm.get('code')?.disable();
    this.colorModalOpen = true;
  }

  closeColorModal(): void {
    if (this.savingColor) {
      return;
    }
    this.colorModalOpen = false;
  }

  submitColor(): void {
    this.clearColorFormErrors();
    if (this.colorForm.invalid) {
      this.colorForm.markAllAsTouched();
      this.colorFormErrorTitle = 'Dữ liệu chưa đầy đủ';
      this.colorFormErrorMessage = 'Vui lòng kiểm tra lại mã màu và tên màu.';
      return;
    }

    const raw = this.colorForm.getRawValue();
    const isAmbiguous = Boolean(raw.ambiguous);
    const reason = (raw.reason || '').trim();

    if (isAmbiguous && !reason) {
      this.colorFormErrorTitle = 'Thiếu lý do mơ hồ';
      this.colorFormErrorMessage =
        'Màu sắc ở trạng thái mơ hồ bắt buộc phải nhập lý do để AI gợi ý câu hỏi CSKH.';
      return;
    }

    const payload: UpsertColorRequest = {
      code: (raw.code || '').trim().toUpperCase(),
      name: (raw.name || '').trim(),
      aliases: parseAliasTokens(raw.aliasesText),
      ambiguous: isAmbiguous,
      reason: isAmbiguous ? reason : undefined
    };

    this.savingColor = true;
    this.catalogService
      .upsertColor(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.savingColor = false;
          if (res.data) {
            this.applyOverview(res.data);
          }
          this.colorModalOpen = false;
          this.toastr.success(
            'Lưu màu sắc thành công',
            res.message || `Đã cập nhật màu ${payload.name} (${payload.code}).`
          );
        },
        error: (err) => {
          this.savingColor = false;
          const normalized = this.apiError.normalize(err, 'Không thể lưu màu sắc vào danh mục.');
          this.colorFormErrorTitle = normalized.title;
          this.colorFormErrorMessage = normalized.message;
          this.colorFieldErrors = normalized.fieldErrors;
          this.toastr.error(normalized.title, normalized.message);
        }
      });
  }

  // ─── Status / Delete Modal ─────────────────────────────────

  openToggleProductStatusModal(product: ProductResponse): void {
    this.deleteTargetType = product.active ? 'product-pause' : 'product-activate';
    this.deleteTargetCode = product.sku;
    this.deleteTargetLabel = `${product.sku} — ${product.name}`;
    this.deleteErrorTitle = '';
    this.deleteErrorMessage = '';
    this.deleteModalOpen = true;
  }

  openDeleteColorModal(color: ColorResponse): void {
    this.deleteTargetType = 'color';
    this.deleteTargetCode = color.code;
    this.deleteTargetLabel = `${color.name} (${color.code})`;
    this.deleteErrorTitle = '';
    this.deleteErrorMessage = '';
    this.deleteModalOpen = true;
  }

  closeDeleteModal(): void {
    if (this.deletingItem) {
      return;
    }
    this.deleteModalOpen = false;
    this.deleteTargetType = null;
  }

  confirmDelete(): void {
    if (!this.deleteTargetType || !this.deleteTargetCode) {
      return;
    }
    this.deletingItem = true;
    this.deleteErrorTitle = '';
    this.deleteErrorMessage = '';

    const targetType = this.deleteTargetType;
    const targetLabel = this.deleteTargetLabel;
    const request$ =
      targetType === 'product-pause'
        ? this.catalogService.updateProductStatus(this.deleteTargetCode, false)
        : targetType === 'product-activate'
          ? this.catalogService.updateProductStatus(this.deleteTargetCode, true)
          : this.catalogService.deleteColorByCode(this.deleteTargetCode);

    request$.pipe(takeUntil(this.destroy$)).subscribe({
      next: (res) => {
        this.deletingItem = false;
        if (res.data) {
          this.applyOverview(res.data);
        }
        this.deleteModalOpen = false;
        this.deleteTargetType = null;
        if (targetType === 'product-pause' || targetType === 'product-activate') {
          this.loadProducts();
        }
        const successTitle =
          targetType === 'product-pause'
            ? 'Đã ngừng kinh doanh sản phẩm'
            : targetType === 'product-activate'
              ? 'Đã mở kinh doanh lại sản phẩm'
              : 'Đã xóa màu sắc';
        this.toastr.success(successTitle, res.message || `Đã cập nhật ${targetLabel}.`);
      },
      error: (err) => {
        this.deletingItem = false;
        const normalized = this.apiError.normalize(err, 'Không thể cập nhật mục đã chọn.');
        this.deleteErrorTitle = normalized.title;
        this.deleteErrorMessage = normalized.message;
        this.toastr.error(normalized.title, normalized.message);
      }
    });
  }

  // ─── Data Loading & Helpers ────────────────────────────────

  private loadOverview(): void {
    this.loadingOverview = true;
    this.pageErrorTitle = '';
    this.pageErrorMessage = '';

    this.catalogService
      .getOverview()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.loadingOverview = false;
          if (res.data) {
            this.applyOverview(res.data);
          }
        },
        error: (err) => {
          this.loadingOverview = false;
          const normalized = this.apiError.normalize(err, 'Không thể tải dữ liệu danh mục Catalog.');
          this.pageErrorTitle = normalized.title;
          this.pageErrorMessage = normalized.message;
        }
      });
  }

  private loadProducts(): void {
    this.loadingProducts = true;
    const activeFilter =
      this.selectedStatus === 'true' ? true : this.selectedStatus === 'false' ? false : null;

    this.catalogService
      .searchProducts(
        this.selectedCategoryCode,
        this.searchKeyword,
        this.currentPage,
        this.pageSize,
        activeFilter
      )
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.loadingProducts = false;
          const page = res.data;
          this.products = page?.content ?? [];
          this.totalElements = page?.total_elements ?? this.products.length;
          this.totalPages = Math.max(page?.total_pages ?? 1, 1);
        },
        error: (err) => {
          this.loadingProducts = false;
          const normalized = this.apiError.normalize(err, 'Không thể tìm kiếm danh sách sản phẩm.');
          this.pageErrorTitle = normalized.title;
          this.pageErrorMessage = normalized.message;
        }
      });
  }

  private applyOverview(overview: CatalogOverviewResponse): void {
    this.categories = overview.categories ?? [];
    this.overviewProducts = overview.products ?? [];
    this.allProductsCount = this.overviewProducts.length;
    this.colors = overview.colors ?? [];
    this.sizes = overview.sizes ?? [];
  }

  private getAllKnownProducts(): ProductResponse[] {
    const mergedBySku = new Map<string, ProductResponse>();
    for (const item of [...this.overviewProducts, ...this.products]) {
      if (item?.sku) {
        mergedBySku.set(item.sku.toUpperCase(), item);
      }
    }
    return Array.from(mergedBySku.values());
  }

  private refreshCategorySuggestedAliases(categoryCode: string | null | undefined): void {
    this.suggestedCategoryAliases = collectCategorySuggestedAliases(
      categoryCode,
      this.categories,
      this.getAllKnownProducts()
    );
  }

  private syncNextProductSkuFromServer(categoryCode: string): void {
    if (!categoryCode || !categoryCode.trim()) {
      return;
    }
    this.catalogService
      .getNextProductSku(categoryCode.trim())
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          if (
            res.data &&
            !this.editingProductSku &&
            this.productForm.get('category_id')?.value === categoryCode
          ) {
            this.productForm.get('sku')?.setValue(res.data);
          }
        },
        error: () => {
          // Instant client-computed SKU remains displayed as fallback
        }
      });
  }

  private clearProductFormErrors(): void {
    this.productFormErrorTitle = '';
    this.productFormErrorMessage = '';
    this.productFieldErrors = [];
  }

  private clearColorFormErrors(): void {
    this.colorFormErrorTitle = '';
    this.colorFormErrorMessage = '';
    this.colorFieldErrors = [];
  }
}
