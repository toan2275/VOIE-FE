import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';
import { UpsertColorRequest, UpsertProductRequest } from '../../dto/request/Catalog/CatalogRequest';
import {
  CatalogOverviewResponse,
  CategoryResponse,
  ColorResponse,
  ProductResponse,
  SizeResponse
} from '../../dto/response/Catalog/CatalogResponse';
import {
  CATALOG_PAGE_SIZE_OPTIONS,
  DEFAULT_CATALOG_PAGE_SIZE,
  PageState,
  UiErrorState,
  clampPage,
  collectCategorySuggestedAliases,
  computeNextProductSku,
  createPageState,
  deduplicateAliases,
  emptyUiError,
  hasAlias,
  normalizeLookup,
  paginateItems,
  parseAliasTokens,
  toUiError
} from '../../helper/catalog-utils';
import { AuthService } from '../../service/AuthService/auth-service.service';
import { CatalogService } from '../../service/CatalogService/catalog.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';

type CatalogTab = 'products' | 'categories' | 'colors' | 'sizes';
type ClientCatalogTab = 'categories' | 'colors' | 'sizes';
type ConfirmModalTarget = 'product-pause' | 'product-activate' | 'color';

const CLIENT_CATALOG_TABS: ClientCatalogTab[] = ['categories', 'colors', 'sizes'];

@Component({
  selector: 'app-catalog',
  templateUrl: './catalog.component.html',
  styleUrls: ['./catalog.component.css']
})
export class CatalogComponent implements OnInit, OnDestroy {
  activeTab: CatalogTab = 'products';

  loadingOverview = false;
  loadingProducts = false;
  pageError: UiErrorState = emptyUiError();

  categories: CategoryResponse[] = [];
  overviewProducts: ProductResponse[] = [];
  allProductsCount = 0;
  colors: ColorResponse[] = [];
  sizes: SizeResponse[] = [];

  products: ProductResponse[] = [];
  selectedCategoryCode = '';
  selectedStatus: '' | 'true' | 'false' = '';
  searchKeyword = '';
  canUpdateCatalog = false;
  readonly pageSizeOptions = CATALOG_PAGE_SIZE_OPTIONS;
  currentPage = 0;
  pageSize = DEFAULT_CATALOG_PAGE_SIZE;
  totalElements = 0;
  totalPages = 1;

  clientPagination: Record<ClientCatalogTab, PageState> = {
    categories: createPageState(),
    colors: createPageState(),
    sizes: createPageState()
  };

  // Product modal
  productModalOpen = false;
  editingProductSku: string | null = null;
  savingProduct = false;
  productFormError: UiErrorState = emptyUiError();
  productForm: FormGroup;
  selectedProductAliases: string[] = [];
  suggestedCategoryAliases: string[] = [];
  customAliasInput = '';

  // Color modal
  colorModalOpen = false;
  editingColorCode: string | null = null;
  savingColor = false;
  colorFormError: UiErrorState = emptyUiError();
  colorForm: FormGroup;

  // Status / delete confirmation modal
  confirmModalOpen = false;
  confirmTargetType: ConfirmModalTarget | null = null;
  confirmTargetCode = '';
  confirmTargetLabel = '';
  confirmingAction = false;
  confirmError: UiErrorState = emptyUiError();

  private readonly searchInput$ = new Subject<string>();
  private readonly destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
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
    this.authService.authState$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.canUpdateCatalog = this.authService.hasAnyPermission(['PERM_CATALOG_UPDATE']);
      });

    this.searchInput$
      .pipe(debounceTime(280), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((keyword) => {
        this.searchKeyword = keyword;
        this.currentPage = 0;
        this.loadProducts();
      });

    this.reloadAll();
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

  get pagedCategories(): CategoryResponse[] {
    const state = this.clientPagination.categories;
    return paginateItems(this.categories, state.page, state.pageSize);
  }

  get pagedColors(): ColorResponse[] {
    const state = this.clientPagination.colors;
    return paginateItems(this.colors, state.page, state.pageSize);
  }

  get pagedSizes(): SizeResponse[] {
    const state = this.clientPagination.sizes;
    return paginateItems(this.sizes, state.page, state.pageSize);
  }

  get confirmModalTitle(): string {
    if (this.confirmTargetType === 'product-pause') {
      return 'Xác nhận ngừng kinh doanh sản phẩm';
    }
    if (this.confirmTargetType === 'product-activate') {
      return 'Xác nhận mở kinh doanh lại sản phẩm';
    }
    return 'Xác nhận xóa màu sắc';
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

  onProductPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 0;
    this.loadProducts();
  }

  onClientPageChange(tab: ClientCatalogTab, page: number): void {
    const state = this.clientPagination[tab];
    state.page = clampPage(page, this.getClientListLength(tab), state.pageSize);
  }

  onClientPageSizeChange(tab: ClientCatalogTab, size: number): void {
    const state = this.clientPagination[tab];
    state.pageSize = size;
    state.page = 0;
  }

  openVariants(sku: string): void {
    this.router.navigate(['/catalog-variants'], { queryParams: { sku } });
  }

  // ─── Product Modal & Alias Picker ──────────────────────────

  openCreateProductModal(): void {
    this.editingProductSku = null;
    this.productFormError = emptyUiError();
    const defaultCategory = this.categories[0]?.category_code ?? '';
    const instantSku = computeNextProductSku(defaultCategory, this.getAllKnownProducts());

    this.productForm.reset({ sku: instantSku, category_id: defaultCategory, name: '' });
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
    this.productFormError = emptyUiError();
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
    if (!this.savingProduct) {
      this.productModalOpen = false;
    }
  }

  onProductCategoryChange(categoryCode: string): void {
    this.refreshCategorySuggestedAliases(categoryCode);
    if (this.editingProductSku) {
      return;
    }
    this.productForm.get('sku')?.setValue(computeNextProductSku(categoryCode, this.getAllKnownProducts()));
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
    if (incoming.length > 0) {
      this.selectedProductAliases = deduplicateAliases([...this.selectedProductAliases, ...incoming]);
    }
    this.customAliasInput = '';
  }

  submitProduct(): void {
    this.productFormError = emptyUiError();
    this.addCustomAliases();

    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      this.productFormError = {
        title: 'Dữ liệu chưa đầy đủ',
        message: 'Vui lòng điền đầy đủ các trường bắt buộc được đánh dấu đỏ.',
        fieldErrors: []
      };
      return;
    }

    const raw = this.productForm.getRawValue();
    const payload: UpsertProductRequest = {
      sku: this.editingProductSku ?? undefined,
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
        this.productFormError = toUiError(normalized);
        this.toastr.error(normalized.title, normalized.message);
      }
    });
  }

  // ─── Color Modal ───────────────────────────────────────────

  openCreateColorModal(): void {
    this.editingColorCode = null;
    this.colorFormError = emptyUiError();
    this.colorForm.reset({ code: '', name: '', aliasesText: '', ambiguous: false, reason: '' });
    this.colorForm.get('code')?.enable();
    this.colorModalOpen = true;
  }

  openEditColorModal(color: ColorResponse): void {
    this.editingColorCode = color.code;
    this.colorFormError = emptyUiError();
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
    if (!this.savingColor) {
      this.colorModalOpen = false;
    }
  }

  submitColor(): void {
    this.colorFormError = emptyUiError();
    if (this.colorForm.invalid) {
      this.colorForm.markAllAsTouched();
      this.colorFormError = {
        title: 'Dữ liệu chưa đầy đủ',
        message: 'Vui lòng kiểm tra lại mã màu và tên màu.',
        fieldErrors: []
      };
      return;
    }

    const raw = this.colorForm.getRawValue();
    const isAmbiguous = Boolean(raw.ambiguous);
    const reason = (raw.reason || '').trim();

    if (isAmbiguous && !reason) {
      this.colorFormError = {
        title: 'Thiếu lý do mơ hồ',
        message: 'Màu sắc ở trạng thái mơ hồ bắt buộc phải nhập lý do để AI gợi ý câu hỏi CSKH.',
        fieldErrors: []
      };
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
          this.colorFormError = toUiError(normalized);
          this.toastr.error(normalized.title, normalized.message);
        }
      });
  }

  // ─── Status / Delete Confirmation Modal ────────────────────

  openToggleProductStatusModal(product: ProductResponse): void {
    this.openConfirmModal(
      product.active ? 'product-pause' : 'product-activate',
      product.sku,
      `${product.sku} — ${product.name}`
    );
  }

  openDeleteColorModal(color: ColorResponse): void {
    this.openConfirmModal('color', color.code, `${color.name} (${color.code})`);
  }

  closeConfirmModal(): void {
    if (!this.confirmingAction) {
      this.confirmModalOpen = false;
      this.confirmTargetType = null;
    }
  }

  confirmAction(): void {
    if (!this.confirmTargetType || !this.confirmTargetCode) {
      return;
    }
    this.confirmingAction = true;
    this.confirmError = emptyUiError();

    const targetType = this.confirmTargetType;
    const targetLabel = this.confirmTargetLabel;
    const request$ =
      targetType === 'product-pause'
        ? this.catalogService.updateProductStatus(this.confirmTargetCode, false)
        : targetType === 'product-activate'
          ? this.catalogService.updateProductStatus(this.confirmTargetCode, true)
          : this.catalogService.deleteColorByCode(this.confirmTargetCode);

    request$.pipe(takeUntil(this.destroy$)).subscribe({
      next: (res) => {
        this.confirmingAction = false;
        if (res.data) {
          this.applyOverview(res.data);
        }
        this.confirmModalOpen = false;
        this.confirmTargetType = null;
        if (targetType !== 'color') {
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
        this.confirmingAction = false;
        const normalized = this.apiError.normalize(err, 'Không thể cập nhật mục đã chọn.');
        this.confirmError = toUiError(normalized);
        this.toastr.error(normalized.title, normalized.message);
      }
    });
  }

  // ─── Data Loading & Helpers ────────────────────────────────

  private openConfirmModal(type: ConfirmModalTarget, code: string, label: string): void {
    this.confirmTargetType = type;
    this.confirmTargetCode = code;
    this.confirmTargetLabel = label;
    this.confirmError = emptyUiError();
    this.confirmModalOpen = true;
  }

  private loadOverview(): void {
    this.loadingOverview = true;
    this.pageError = emptyUiError();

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
          this.pageError = toUiError(this.apiError.normalize(err, 'Không thể tải dữ liệu danh mục Catalog.'));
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
          this.pageError = toUiError(this.apiError.normalize(err, 'Không thể tìm kiếm danh sách sản phẩm.'));
        }
      });
  }

  private applyOverview(overview: CatalogOverviewResponse): void {
    this.categories = overview.categories ?? [];
    this.overviewProducts = overview.products ?? [];
    this.allProductsCount = this.overviewProducts.length;
    this.colors = overview.colors ?? [];
    this.sizes = overview.sizes ?? [];
    CLIENT_CATALOG_TABS.forEach((tab) => {
      const state = this.clientPagination[tab];
      state.page = clampPage(state.page, this.getClientListLength(tab), state.pageSize);
    });
  }

  private getClientListLength(tab: ClientCatalogTab): number {
    const lists: Record<ClientCatalogTab, readonly unknown[]> = {
      categories: this.categories,
      colors: this.colors,
      sizes: this.sizes
    };
    return lists[tab].length;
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
          // Client-computed SKU remains visible as fallback
        }
      });
  }
}
