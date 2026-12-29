import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import {
  CreateDraftOrderRequest,
  DraftOrderItemRequest
} from '../../dto/request/Order/DraftOrderRequest';
import {
  ColorResponse,
  ProductResponse,
  SizeResponse
} from '../../dto/response/Catalog/CatalogResponse';
import { ProductVariantResponse } from '../../dto/response/Catalog/VariantResponse';
import {
  DraftOrderItemResponse,
  DraftOrderResponse
} from '../../dto/response/Order/DraftOrderResponse';
import { OrderStatus } from '../../helper/enums/OrderStatus';
import {
  CATALOG_PAGE_SIZE_OPTIONS,
  DEFAULT_CATALOG_PAGE_SIZE,
  UiErrorState,
  emptyUiError,
  formatVnd,
  resolveOrderLineVariantMatch,
  toUiError
} from '../../helper/catalog-utils';
import { AuthService } from '../../service/AuthService/auth-service.service';
import { CatalogService } from '../../service/CatalogService/catalog.service';
import { CatalogVariantService } from '../../service/CatalogVariantService/catalog-variant.service';
import { ConversationInboxService } from '../../service/ConversationService/conversation-inbox.service';
import { DraftOrderService } from '../../service/DraftOrderService/draft-order.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';

interface EditableOrderItemForm {
  sku: string;
  variant_id: string | null;
  category_code: string | null;
  raw_product_text: string;
  color: string;
  size: string;
  quantity: number | null;
  unit_price_vnd: number | null;
  stock_warning?: string | null;
}

interface EditableOrderForm {
  customer_name: string;
  phone: string;
  shipping_address: string;
  delivery_time: string;
  price_note: string;
  order_note: string;
  items: EditableOrderItemForm[];
}

@Component({
  selector: 'app-orders',
  templateUrl: './orders.component.html',
  styleUrls: ['./orders.component.css']
})
export class OrdersComponent implements OnInit, OnDestroy {
  readonly formatCurrency = formatVnd;

  loading = false;
  errorState: UiErrorState = emptyUiError();
  orders: DraftOrderResponse[] = [];
  statusFilter: OrderStatus | '' = '';
  page = 0;
  size = DEFAULT_CATALOG_PAGE_SIZE;
  readonly pageSizeOptions = CATALOG_PAGE_SIZE_OPTIONS;
  totalElements = 0;

  canReview = false;
  canEdit = false;

  catalogProducts: ProductResponse[] = [];
  catalogColors: ColorResponse[] = [];
  catalogSizes: SizeResponse[] = [];
  variantsBySku: Record<string, ProductVariantResponse[]> = {};

  selectedOrder: DraftOrderResponse | null = null;
  editMode = false;
  editSaving = false;
  editError: UiErrorState = emptyUiError();
  editForm: EditableOrderForm = this.createEmptyEditForm();

  reviewTargetOrder: DraftOrderResponse | null = null;
  reviewTargetStatus: OrderStatus = 'CONFIRMED';
  reviewNote = '';
  reviewSubmitting = false;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private draftOrderService: DraftOrderService,
    private catalogService: CatalogService,
    private catalogVariantService: CatalogVariantService,
    private authService: AuthService,
    private conversationInboxService: ConversationInboxService,
    private apiError: ApiErrorService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.authService.authState$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.canReview = this.authService.hasAnyPermission(['PERM_ORDER_REVIEW']);
        this.canEdit = this.authService.hasAnyPermission(['PERM_ORDER_REVIEW', 'PERM_ORDER_CREATE']);
      });
    this.loadOrders();
    this.loadCatalogOptions();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadOrders(): void {
    this.loading = true;
    this.errorState = emptyUiError();

    this.draftOrderService
      .getOrders(this.statusFilter, this.page, this.size)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.loading = false;
          this.orders = res.data?.content || [];
          this.totalElements = res.data?.total_elements || 0;
        },
        error: (err) => {
          this.loading = false;
          this.errorState = toUiError(
            this.apiError.normalize(err, 'Không tải được danh sách đơn hàng nháp')
          );
        }
      });
  }

  onStatusFilterChange(status: OrderStatus | ''): void {
    this.statusFilter = status;
    this.page = 0;
    this.loadOrders();
  }

  onPageChange(nextPage: number): void {
    this.page = nextPage;
    this.loadOrders();
  }

  onPageSizeChange(nextSize: number): void {
    this.size = nextSize;
    this.page = 0;
    this.loadOrders();
  }

  viewDetail(order: DraftOrderResponse): void {
    this.selectedOrder = order;
    this.editMode = false;
    this.editError = emptyUiError();
  }

  closeDetail(): void {
    this.selectedOrder = null;
    this.editMode = false;
    this.editError = emptyUiError();
  }

  canEditSelectedOrder(): boolean {
    return !!this.selectedOrder && this.canEdit && this.selectedOrder.status === 'PENDING_REVIEW';
  }

  startEditOrder(): void {
    if (!this.selectedOrder || !this.canEditSelectedOrder()) {
      return;
    }
    this.editError = emptyUiError();
    this.editForm = {
      customer_name: this.selectedOrder.customer_name || '',
      phone: this.selectedOrder.phone || '',
      shipping_address: this.selectedOrder.shipping_address || '',
      delivery_time: this.selectedOrder.delivery_time || '',
      price_note: this.selectedOrder.price_note || '',
      order_note: this.selectedOrder.order_note || '',
      items: (this.selectedOrder.items || []).map((item) => ({
        sku: item.sku || '',
        variant_id: item.variant_id || null,
        category_code: item.category_code || null,
        raw_product_text: item.raw_product_text || '',
        color: item.color || '',
        size: item.size || '',
        quantity: item.quantity ?? 1,
        unit_price_vnd: item.unit_price_vnd ?? null
      }))
    };
    if (this.editForm.items.length === 0) {
      this.addEditItem();
    } else {
      for (const item of this.editForm.items) {
        if (item.sku) {
          this.syncEditItemVariantAndPrice(item, item.unit_price_vnd == null || item.unit_price_vnd <= 0);
        }
      }
    }
    this.editMode = true;
  }

  cancelEditOrder(): void {
    this.editMode = false;
    this.editError = emptyUiError();
  }

  addEditItem(): void {
    this.editForm.items = [
      ...this.editForm.items,
      {
        sku: '',
        variant_id: null,
        category_code: null,
        raw_product_text: '',
        color: '',
        size: '',
        quantity: 1,
        unit_price_vnd: null
      }
    ];
  }

  removeEditItem(index: number): void {
    if (this.editForm.items.length <= 1) {
      this.toastr.warning('Đơn hàng phải có ít nhất 1 sản phẩm.');
      return;
    }
    this.editForm.items = this.editForm.items.filter((_, idx) => idx !== index);
  }

  onEditItemSkuChange(item: EditableOrderItemForm, sku: string): void {
    item.sku = sku;
    item.variant_id = null;
    const product = this.catalogProducts.find((p) => p.sku === sku);
    if (product) {
      item.raw_product_text = product.name;
      item.category_code = product.category_code || null;
    } else if (!sku) {
      item.category_code = null;
    }
    this.syncEditItemVariantAndPrice(item, true);
  }

  onEditItemAttributeChange(item: EditableOrderItemForm): void {
    this.syncEditItemVariantAndPrice(item, true);
  }

  onEditItemQuantityChange(item: EditableOrderItemForm): void {
    this.syncEditItemVariantAndPrice(item, false);
  }

  private ensureVariantsLoaded(sku: string, onReady: (variants: ProductVariantResponse[]) => void): void {
    const cleanSku = (sku || '').trim().toUpperCase();
    if (!cleanSku) {
      onReady([]);
      return;
    }
    if (this.variantsBySku[cleanSku]) {
      onReady(this.variantsBySku[cleanSku]);
      return;
    }
    this.catalogVariantService
      .getVariantsBySku(cleanSku)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const list = res.data || [];
          this.variantsBySku[cleanSku] = list;
          onReady(list);
        },
        error: () => {
          onReady([]);
        }
      });
  }

  private syncEditItemVariantAndPrice(item: EditableOrderItemForm, overwritePrice: boolean): void {
    const cleanSku = (item.sku || '').trim().toUpperCase();
    if (!cleanSku) {
      item.variant_id = null;
      item.stock_warning = null;
      if (overwritePrice) {
        item.unit_price_vnd = null;
      }
      return;
    }
    this.ensureVariantsLoaded(cleanSku, (variants) => {
      if ((item.sku || '').trim().toUpperCase() !== cleanSku) {
        return;
      }
      const res = resolveOrderLineVariantMatch(
        item.color,
        item.size,
        item.quantity,
        variants,
        this.catalogColors
      );
      item.variant_id = res.matchedVariant?.id ?? null;
      item.stock_warning = res.stockWarning;
      if (overwritePrice && res.suggestedPriceVnd != null) {
        item.unit_price_vnd = res.suggestedPriceVnd;
      }
    });
  }

  get estimatedEditTotalVnd(): number {
    return this.editForm.items.reduce((sum, item) => {
      const qty = item.quantity && item.quantity > 0 ? item.quantity : 0;
      const price = item.unit_price_vnd && item.unit_price_vnd > 0 ? item.unit_price_vnd : 0;
      return sum + qty * price;
    }, 0);
  }

  getLineTotalVnd(item: DraftOrderItemResponse): number | null {
    if (!item.quantity || !item.unit_price_vnd) {
      return null;
    }
    return item.quantity * item.unit_price_vnd;
  }

  saveOrderEdit(): void {
    if (!this.selectedOrder) {
      return;
    }

    const payload = this.buildUpdateOrderPayload(this.selectedOrder);
    if (!payload) {
      this.toastr.warning('Vui lòng nhập ít nhất 1 sản phẩm hợp lệ.');
      return;
    }

    this.editSaving = true;
    this.editError = emptyUiError();

    this.draftOrderService
      .updateDraftOrder(this.selectedOrder.id, payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.editSaving = false;
          this.editMode = false;
          const updated = res.data;
          if (updated) {
            this.selectedOrder = updated;
            this.orders = this.orders.map((o) => (o.id === updated.id ? updated : o));
          }
          this.conversationInboxService.notifyConversationUpdated('*');
          this.toastr.success('Đã lưu thay đổi thông tin đơn hàng.');
        },
        error: (err) => {
          this.editSaving = false;
          this.editError = toUiError(
            this.apiError.normalize(err, 'Không cập nhật được thông tin đơn hàng')
          );
        }
      });
  }

  private buildUpdateOrderPayload(order: DraftOrderResponse): CreateDraftOrderRequest | null {
    const validItems: DraftOrderItemRequest[] = this.editForm.items
      .filter((item) => item.raw_product_text.trim() || item.sku.trim())
      .map((item) => ({
        sku: item.sku.trim() || null,
        variant_id: item.variant_id || null,
        category_code: item.category_code || null,
        raw_product_text: item.raw_product_text.trim() || item.sku.trim(),
        quantity: item.quantity && item.quantity > 0 ? item.quantity : null,
        unit_price_vnd: item.unit_price_vnd != null && item.unit_price_vnd >= 0 ? item.unit_price_vnd : null,
        color: item.color.trim() || null,
        size: item.size.trim() || null,
        sku_status: item.sku.trim() ? 'FOUND' : 'MISSING'
      }));

    if (validItems.length === 0) {
      return null;
    }

    return {
      raw_message: order.raw_message || 'Đơn hàng cập nhật thủ công',
      customer_name: this.editForm.customer_name.trim() || null,
      phone: this.editForm.phone.trim() || null,
      shipping_address: this.editForm.shipping_address.trim() || null,
      delivery_time: this.editForm.delivery_time.trim() || null,
      price_note: this.editForm.price_note.trim() || null,
      order_note: this.editForm.order_note.trim() || null,
      extraction_engine: order.extraction_engine || 'M3_hybrid_ner_norm',
      items: validItems
    };
  }

  openReviewFromDetail(targetStatus: OrderStatus): void {
    if (!this.selectedOrder) {
      return;
    }
    this.openReviewModal(this.selectedOrder, targetStatus);
  }

  openReviewModal(order: DraftOrderResponse, targetStatus: OrderStatus): void {
    this.reviewTargetOrder = order;
    this.reviewTargetStatus = targetStatus;
    this.reviewNote = '';
  }

  closeReviewModal(): void {
    this.reviewTargetOrder = null;
  }

  submitReview(): void {
    if (!this.reviewTargetOrder) {
      return;
    }
    this.reviewSubmitting = true;
    const orderId = this.reviewTargetOrder.id;

    this.draftOrderService
      .reviewOrder(orderId, {
        status: this.reviewTargetStatus,
        note: this.reviewNote.trim() || undefined
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.reviewSubmitting = false;
          this.reviewTargetOrder = null;
          const updated = res.data;
          if (updated) {
            this.orders = this.orders.map((o) => (o.id === updated.id ? updated : o));
            if (this.selectedOrder?.id === updated.id) {
              this.selectedOrder = updated;
              this.editMode = false;
            }
          }
          this.conversationInboxService.notifyConversationUpdated('*');
          this.toastr.success(`Đã cập nhật trạng thái đơn hàng sang ${this.getStatusLabel(this.reviewTargetStatus)}.`);
        },
        error: (err) => {
          this.reviewSubmitting = false;
          this.toastr.error(this.apiError.normalize(err, 'Không cập nhật được trạng thái đơn hàng').message);
        }
      });
  }

  getStatusBadgeClass(status: OrderStatus): string {
    switch (status) {
      case 'CONFIRMED':
        return 'badge-success';
      case 'RETURN_REQUESTED':
        return 'badge-warning';
      case 'RETURNED':
      case 'REJECTED':
        return 'badge-danger';
      case 'CANCELLED':
        return 'badge-draft';
      default:
        return 'badge-warning';
    }
  }

  getStatusLabel(status: OrderStatus): string {
    switch (status) {
      case 'CONFIRMED':
        return 'Đã chốt đơn';
      case 'RETURN_REQUESTED':
        return 'Yêu cầu trả/đổi';
      case 'RETURNED':
        return 'Đã trả hàng';
      case 'REJECTED':
        return 'Từ chối';
      case 'CANCELLED':
        return 'Đã hủy';
      default:
        return 'Chờ duyệt';
    }
  }

  private loadCatalogOptions(): void {
    this.catalogService
      .getOverview()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.catalogProducts = res.data?.products || [];
          this.catalogColors = (res.data?.colors || []).filter((c) => !c.ambiguous);
          this.catalogSizes = (res.data?.sizes || []).filter((s) => !s.ambiguous);
        },
        error: () => {
          // Non-blocking: operator can still edit free text fields if catalog fails to preload
        }
      });
  }

  private createEmptyEditForm(): EditableOrderForm {
    return {
      customer_name: '',
      phone: '',
      shipping_address: '',
      delivery_time: '',
      price_note: '',
      order_note: '',
      items: []
    };
  }
}
