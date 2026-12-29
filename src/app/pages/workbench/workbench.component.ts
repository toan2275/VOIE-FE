import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subject, interval, takeUntil } from 'rxjs';
import {
  CreateConversationRequest,
  UpdateConversationStatusRequest
} from '../../dto/request/Conversation/ConversationRequest';
import { LlmOptionsRequest } from '../../dto/request/Extraction/LlmOptionsRequest';
import {
  CreateDraftOrderRequest,
  DraftOrderItemRequest,
  EvidenceSpanRequest
} from '../../dto/request/Order/DraftOrderRequest';
import { ColorResponse, ProductResponse } from '../../dto/response/Catalog/CatalogResponse';
import { ProductVariantResponse } from '../../dto/response/Catalog/VariantResponse';
import {
  ConversationAiWorkspaceResponse,
  ConversationMessageResponse,
  ConversationSessionResponse
} from '../../dto/response/Conversation/ConversationInboxResponse';
import { CustomerResponse } from '../../dto/response/Customer/CustomerResponse';
import {
  ConversationAiAssistResponse,
  FieldResultResponse,
  LlmPreprocessResponse,
  MultiTurnExtractResponse,
  ProductAdviceItemResponse,
  ReferencedOrderContextResponse,
  TurnExtractionResponse
} from '../../dto/response/Extraction/ExtractionResponse';
import { LlmStatusResponse } from '../../dto/response/Health/HealthResponse';
import { DraftOrderResponse } from '../../dto/response/Order/DraftOrderResponse';
import { ConversationStatus } from '../../helper/enums/ConversationStatus';
import { EntityLabel } from '../../helper/enums/EntityLabel';
import { FieldStatus } from '../../helper/enums/FieldStatus';
import { MessageSenderType } from '../../helper/enums/MessageSenderType';
import { OrderStatus } from '../../helper/enums/OrderStatus';
import {
  DEFAULT_CATALOG_PAGE_SIZE,
  UiErrorState,
  computeTotalPages,
  emptyUiError,
  formatVnd,
  getActiveColorNamesForVariants,
  getActiveSizesForVariants,
  resolveOrderLineVariantMatch,
  toUiError
} from '../../helper/catalog-utils';
import {
  buildSafeEvidenceSpans as buildEvidenceSpansHelper,
  getConversationStatusBadgeClass,
  getConversationStatusLabel,
  getFieldStatusBadgeClass,
  getFieldStatusLabel as getFieldStatusLabelHelper,
  getLinkedOrderAlertClass as getLinkedOrderAlertClassHelper,
  getLinkedOrderBadgeClass as getLinkedOrderBadgeClassHelper,
  getLinkedOrderLabel as getLinkedOrderLabelHelper
} from '../../helper/status-display-utils';
import { CatalogService } from '../../service/CatalogService/catalog.service';
import { CatalogVariantService } from '../../service/CatalogVariantService/catalog-variant.service';
import { ConversationInboxService } from '../../service/ConversationService/conversation-inbox.service';
import { CustomerService } from '../../service/CustomerService/customer.service';
import {
  getCustomerTierBadgeClass,
  getCustomerTierLabel,
  isVipCustomerTier
} from '../../helper/customer-tier-utils';
import { DraftOrderService } from '../../service/DraftOrderService/draft-order.service';
import { LlmService } from '../../service/LlmService/llm.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';
import { VoiePreferencesService } from '../../service/SystemService/voie-preferences.service';

export type ConversationQueueFilter = 'ACTIVE' | ConversationStatus | 'ALL';

export interface EditableOrderLine {
  sku: string;
  variant_id: string | null;
  category_code: string | null;
  raw_product_text: string;
  color: string;
  size: string;
  quantity: number | null;
  unit_price_vnd: number | null;
  sku_status: FieldStatus;
  out_of_stock: boolean;
  stock_warning: string | null;
}

@Component({
  selector: 'app-workbench',
  templateUrl: './workbench.component.html',
  styleUrls: ['./workbench.component.css']
})
export class WorkbenchComponent implements OnInit, OnDestroy {
  readonly formatCurrency = formatVnd;
  readonly fieldDisplayOrder: Array<{ key: string; label: string }> = [
    { key: 'ITEM', label: 'Sản phẩm' },
    { key: 'ATTR_COLOR', label: 'Màu sắc' },
    { key: 'ATTR_SIZE', label: 'Size' },
    { key: 'QTY', label: 'Số lượng' },
    { key: 'NAME', label: 'Người nhận' },
    { key: 'PHONE', label: 'SĐT' },
    { key: 'ADDR', label: 'Địa chỉ' },
    { key: 'TIME', label: 'Giao hàng' },
    { key: 'PRICE_NOTE', label: 'Ghi chú giá' }
  ];

  // Global status & optional assistant config
  llmStatus: LlmStatusResponse | null = null;
  useLlm = false;
  selectedLlmProvider: 'auto' | 'gemini' | 'openai' | 'offline' = 'auto';
  autoAnalyzeOnCustomerMsg = true;

  // 3-Column Layout & Clean SaaS UI state
  rightPanelTab: 'order' | 'insights' = 'order';
  showTurnHighlights = false;
  readonly requiredOrderKeys: Array<{ key: string; label: string }> = [
    { key: 'ITEM', label: 'Sản phẩm' },
    { key: 'ATTR_COLOR', label: 'Màu sắc' },
    { key: 'ATTR_SIZE', label: 'Size' },
    { key: 'QTY', label: 'Số lượng' },
    { key: 'PHONE', label: 'SĐT' },
    { key: 'ADDR', label: 'Địa chỉ' }
  ];

  // Catalog reference for manual draft-order selection
  catalogProducts: ProductResponse[] = [];
  catalogColors: ColorResponse[] = [];
  variantsBySku: Record<string, ProductVariantResponse[]> = {};

  // Zone 1: Customers / Conversations list
  loadingConversations = false;
  conversationsError: UiErrorState = emptyUiError();
  conversations: ConversationSessionResponse[] = [];
  totalConversations = 0;
  conversationsPage = 0;
  readonly conversationsPageSize = DEFAULT_CATALOG_PAGE_SIZE;
  searchKeyword = '';
  statusFilter: ConversationQueueFilter = 'ACTIVE';

  // Active thread (Zone 2)
  loadingThread = false;
  activeConversation: ConversationSessionResponse | null = null;
  selectedMessageIds = new Set<string>();
  composerSender: MessageSenderType = 'STAFF';
  composerText = '';
  sendingMessage = false;

  // Create conversation session modal
  createModalOpen = false;
  creatingConversation = false;
  newCustomerName = '';
  newChannel = 'PANCAKE';
  newInitialMessage = '';

  // Zone 3: AI Hỗ Trợ (LLM Assist + M3 Hybrid Extraction + Collapsible M2 Normalizer)
  analyzingAi = false;
  aiError: UiErrorState = emptyUiError();
  llmAssist: ConversationAiAssistResponse | null = null;
  m3Extraction: MultiTurnExtractResponse | null = null;
  quickQuestionLoadingField: string | null = null;
  quickSuggestedQuestion: string | null = null;
  quickQuestionProvider: string | null = null;

  // Collapsible M2 Normalizer & Offset Alignment Map drawer
  normalizerOpen = false;
  normalizerInput = '';
  normalizerLoading = false;
  normalizerResult: LlmPreprocessResponse | null = null;

  // Zone 4: Editable Draft Order & CRM Lookup
  matchedCrmCustomer: CustomerResponse | null = null;
  lookingUpCrm = false;
  savingOrder = false;
  processingReferencedOrder = false;
  lastSavedOrder: DraftOrderResponse | null = null;
  orderSaveError: UiErrorState = emptyUiError();

  draftCustomerName = '';
  draftPhone = '';
  draftShippingAddress = '';
  draftDeliveryTime = '';
  draftPriceNote = '';
  draftOrderNote = '';
  draftLines: EditableOrderLine[] = [];

  private requestedConversationId: string | null = null;
  private crmLookupTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private conversationService: ConversationInboxService,
    private llmService: LlmService,
    private draftOrderService: DraftOrderService,
    private customerService: CustomerService,
    private catalogService: CatalogService,
    private catalogVariantService: CatalogVariantService,
    private preferencesService: VoiePreferencesService,
    private apiError: ApiErrorService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    const prefs = this.preferencesService.getPreferences();
    this.selectedLlmProvider = prefs.llmProvider || 'auto';
    this.requestedConversationId = this.route.snapshot.queryParamMap.get('conversationId');
    this.loadInitialWorkspace();

    this.route.queryParamMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const targetId = params.get('conversationId');
      if (targetId && targetId !== this.activeConversation?.id) {
        this.requestedConversationId = targetId;
        this.openRequestedOrFirstConversation();
      }
    });

    this.conversationService.syncEvents$
      .pipe(takeUntil(this.destroy$))
      .subscribe((convId) => {
        this.silentRefreshWorkspace(convId);
      });

    interval(5000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
          return;
        }
        this.silentRefreshWorkspace();
      });
  }

  ngOnDestroy(): void {
    if (this.crmLookupTimer) {
      clearTimeout(this.crmLookupTimer);
    }
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadInitialWorkspace(): void {
    this.loadLlmStatus();
    this.loadCatalogProducts();
    this.loadConversations(true);
  }

  loadLlmStatus(): void {
    this.llmService
      .getStatus()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.llmStatus = res.data || null;
          if (this.llmStatus && (this.llmStatus.gemini_configured || this.llmStatus.openai_configured)) {
            this.useLlm = false; // Default fast deterministic + optional toggle by staff
          }
        },
        error: () => {
          this.llmStatus = null;
        }
      });
  }

  loadCatalogProducts(): void {
    this.catalogService
      .searchProducts('', '', 0, 50, true)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.catalogProducts = res.data?.content || [];
        },
        error: () => {
          this.catalogProducts = [];
        }
      });

    this.catalogService
      .getOverview()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.catalogColors = res.data?.colors || [];
        },
        error: () => void 0
      });
  }

  loadConversations(selectFirstIfNone = false): void {
    this.loadingConversations = true;
    this.conversationsError = emptyUiError();

    const apiStatus: ConversationStatus | '' =
      this.statusFilter === 'ACTIVE' || this.statusFilter === 'ALL' ? '' : this.statusFilter;
    const activeOnly = this.statusFilter === 'ACTIVE';

    this.conversationService
      .getConversations(apiStatus, this.conversationsPage, this.conversationsPageSize, this.searchKeyword, activeOnly)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.loadingConversations = false;
          this.conversations = res.data?.content || [];
          this.totalConversations = res.data?.total_elements ?? this.conversations.length;
          const activeId = this.activeConversation?.id;
          if (this.requestedConversationId) {
            this.openRequestedOrFirstConversation();
          } else if (activeId && this.conversations.some((c) => c.id === activeId)) {
            const summary = this.conversations.find((c) => c.id === activeId);
            if (summary && this.activeConversation) {
              this.activeConversation = { ...this.activeConversation, ...summary, messages: this.activeConversation.messages };
            }
          } else if (selectFirstIfNone && this.conversations.length > 0) {
            this.selectConversation(this.conversations[0]);
          }
        },
        error: (err) => {
          this.loadingConversations = false;
          this.conversationsError = toUiError(
            this.apiError.normalize(err, 'Không tải được danh sách hội thoại Pancake')
          );
        }
      });
  }

  onFilterStatusChange(status: ConversationQueueFilter): void {
    this.statusFilter = status;
    this.conversationsPage = 0;
    this.loadConversations(true);
  }

  onSearchSubmit(): void {
    this.conversationsPage = 0;
    this.loadConversations(false);
  }

  get totalConversationsPages(): number {
    return computeTotalPages(this.totalConversations, this.conversationsPageSize);
  }

  goToConversationsPage(nextPage: number): void {
    if (nextPage < 0 || nextPage >= this.totalConversationsPages || nextPage === this.conversationsPage) {
      return;
    }
    this.conversationsPage = nextPage;
    this.loadConversations(false);
  }

  private silentRefreshWorkspace(targetConvId?: string): void {
    if (this.loadingConversations || this.loadingThread || this.sendingMessage || this.analyzingAi || this.createModalOpen) {
      return;
    }

    const apiStatus: ConversationStatus | '' =
      this.statusFilter === 'ACTIVE' || this.statusFilter === 'ALL' ? '' : this.statusFilter;
    const activeOnly = this.statusFilter === 'ACTIVE';

    this.conversationService
      .getConversations(apiStatus, this.conversationsPage, this.conversationsPageSize, this.searchKeyword, activeOnly)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const freshList = res.data?.content || [];
          this.conversations = freshList;
          this.totalConversations = res.data?.total_elements ?? freshList.length;
          const activeId = this.activeConversation?.id;
          if (!activeId) {
            return;
          }
          if (targetConvId && targetConvId !== '*' && targetConvId !== activeId) {
            return;
          }
          const summary = freshList.find((c) => c.id === activeId);
          const currentCount = this.activeConversation?.messages?.length ?? 0;
          const previewChanged = summary && summary.last_message_preview !== this.activeConversation?.last_message_preview;
          const statusChanged =
            (summary &&
              (summary.status !== this.activeConversation?.status ||
                summary.linked_draft_order_status !== this.activeConversation?.linked_draft_order_status)) ||
            targetConvId === '*';
          const shouldReloadActive =
            previewChanged ||
            statusChanged ||
            (targetConvId && (targetConvId === activeId || targetConvId === '*'));
          if (!shouldReloadActive) {
            return;
          }
          this.conversationService
            .getConversationById(activeId)
            .pipe(takeUntil(this.destroy$))
            .subscribe({
              next: (detailRes) => {
                const detail = detailRes.data;
                if (!detail || this.activeConversation?.id !== activeId) {
                  return;
                }
                const nextMessages = detail.messages || [];
                const added = nextMessages.length > currentCount;
                const prevRound = this.getActiveRound(this.activeConversation);
                const nextRound = this.getActiveRound(detail);
                this.activeConversation = detail;
                if (nextRound !== prevRound) {
                  this.lastSavedOrder = null;
                  this.selectedMessageIds = new Set(
                    nextMessages.filter((m) => (m.order_round ?? 1) === nextRound).map((m) => m.id)
                  );
                  this.restoreOrRunAiForThread(detail);
                } else if (added) {
                  for (const msg of nextMessages) {
                    if ((msg.order_round ?? 1) === nextRound) {
                      this.selectedMessageIds.add(msg.id);
                    }
                  }
                  this.restoreOrRunAiForThread(detail);
                }
              },
              error: () => void 0
            });
        },
        error: () => void 0
      });
  }

  private openRequestedOrFirstConversation(): void {
    const targetId = this.requestedConversationId;
    if (!targetId) {
      return;
    }
    this.requestedConversationId = null;
    const match = this.conversations.find((c) => c.id === targetId);
    if (match) {
      this.selectConversation(match);
      return;
    }
    this.selectConversation({ id: targetId } as ConversationSessionResponse);
  }

  selectConversation(session: ConversationSessionResponse): void {
    this.loadingThread = true;
    this.aiError = emptyUiError();
    this.orderSaveError = emptyUiError();
    this.quickSuggestedQuestion = null;
    this.lastSavedOrder = null;

    this.conversationService
      .getConversationById(session.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.loadingThread = false;
          const detail = res.data;
          if (!detail) {
            return;
          }
          this.activeConversation = detail;
          const activeRound = this.getActiveRound(detail);
          this.selectedMessageIds = new Set(
            (detail.messages || [])
              .filter((m) => (m.order_round ?? 1) === activeRound)
              .map((m) => m.id)
          );
          this.composerSender = 'STAFF';
          this.composerText = '';

          if (detail.unread_count > 0) {
            this.conversationService
              .markAsRead(detail.id)
              .pipe(takeUntil(this.destroy$))
              .subscribe({
                next: (readRes) => {
                  if (readRes.data && this.activeConversation?.id === detail.id) {
                    this.activeConversation = readRes.data;
                    this.updateConversationSummaryInList(readRes.data);
                  }
                }
              });
          }

          this.restoreOrRunAiForThread(detail);
        },
        error: (err) => {
          this.loadingThread = false;
          this.toastr.error(this.apiError.normalize(err, 'Không mở được hội thoại').message);
        }
      });
  }

  private restoreOrRunAiForThread(detail: ConversationSessionResponse): void {
    const messages = detail.messages || [];
    if (messages.length === 0) {
      this.llmAssist = null;
      this.m3Extraction = null;
      this.resetDraftForm(detail.customer_name);
      return;
    }

    if (detail.last_extracted_json && detail.ai_suggested_reply) {
      try {
        const parsedM3 = JSON.parse(detail.last_extracted_json) as MultiTurnExtractResponse;
        this.m3Extraction = parsedM3;
        this.populateDraftFromM3(parsedM3, detail.customer_name);
        // Still run lightweight assist endpoint only if user clicks or missing product advice
        this.runAiAssist(true);
        return;
      } catch {
        // Fall through to live analysis
      }
    }
    this.runAiAssist(true);
  }

  runAiAssist(silent = false): void {
    if (!this.activeConversation) {
      return;
    }
    const messages = this.activeConversation.messages || [];
    const targetIds = messages
      .filter((m) => this.selectedMessageIds.size === 0 || this.selectedMessageIds.has(m.id))
      .map((m) => m.id);

    if (targetIds.length === 0) {
      if (!silent) {
        this.toastr.warning('Vui lòng chọn ít nhất 1 tin nhắn để AI phân tích.');
      }
      return;
    }

    this.analyzingAi = true;
    this.aiError = emptyUiError();

    this.conversationService
      .runAiAssist(this.activeConversation.id, {
        selected_message_ids: targetIds,
        use_llm: this.useLlm && this.selectedLlmProvider !== 'offline',
        llm: this.buildLlmOptions()
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.analyzingAi = false;
          const workspace: ConversationAiWorkspaceResponse | undefined = res.data;
          if (!workspace) {
            return;
          }
          this.activeConversation = workspace.conversation;
          this.llmAssist = workspace.llm_assist;
          this.m3Extraction = workspace.m3_extraction;
          this.updateConversationSummaryInList(workspace.conversation);
          this.populateDraftFromM3(workspace.m3_extraction, workspace.conversation.customer_name);

          if (!silent) {
            this.toastr.success('Đã cập nhật phân tích M3 & gợi ý trả lời LLM.');
          }
        },
        error: (err) => {
          this.analyzingAi = false;
          this.aiError = toUiError(this.apiError.normalize(err, 'Không chạy được AI hỗ trợ'));
        }
      });
  }

  toggleTurnSelection(messageId: string): void {
    if (this.selectedMessageIds.has(messageId)) {
      this.selectedMessageIds.delete(messageId);
    } else {
      this.selectedMessageIds.add(messageId);
    }
  }

  isTurnSelected(messageId: string): boolean {
    return this.selectedMessageIds.has(messageId);
  }

  selectAllTurns(): void {
    const msgs = this.activeConversation?.messages || [];
    this.selectedMessageIds = new Set(msgs.map((m) => m.id));
  }

  insertSuggestedReplyToComposer(text?: string | null): void {
    const content = (text || this.llmAssist?.suggested_reply || this.activeConversation?.ai_suggested_reply || '').trim();
    if (!content) {
      return;
    }
    this.composerSender = 'STAFF';
    this.composerText = content;
  }

  sendSuggestedReplyImmediately(): void {
    const content = (this.llmAssist?.suggested_reply || this.activeConversation?.ai_suggested_reply || '').trim();
    if (!content || !this.activeConversation || this.sendingMessage) {
      return;
    }
    this.postMessage(content, 'STAFF', true);
  }

  submitComposerMessage(): void {
    const text = this.composerText.trim();
    if (!text || !this.activeConversation || this.sendingMessage) {
      return;
    }
    this.postMessage(text, this.composerSender, false);
  }

  private postMessage(text: string, senderType: MessageSenderType, isAiSuggested: boolean): void {
    if (!this.activeConversation) {
      return;
    }
    const convId = this.activeConversation.id;
    const prevRound = this.getActiveRound(this.activeConversation);
    this.sendingMessage = true;

    this.conversationService
      .appendMessage(convId, {
        sender_type: senderType,
        message_text: text,
        is_ai_suggested: isAiSuggested
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.sendingMessage = false;
          const savedMsg: ConversationMessageResponse | undefined = res.data;
          if (!savedMsg || !this.activeConversation) {
            return;
          }
          const roundChanged = savedMsg.order_round != null && savedMsg.order_round !== prevRound;
          if (text === this.composerText.trim()) {
            this.composerText = '';
          }
          this.conversationService.notifyConversationUpdated(convId);
          this.loadConversations(false);

          if (roundChanged) {
            this.lastSavedOrder = null;
            this.conversationService
              .getConversationById(convId)
              .pipe(takeUntil(this.destroy$))
              .subscribe({
                next: (detailRes) => {
                  const detail = detailRes.data;
                  if (!detail || this.activeConversation?.id !== convId) {
                    return;
                  }
                  this.activeConversation = detail;
                  const activeRound = this.getActiveRound(detail);
                  this.selectedMessageIds = new Set(
                    (detail.messages || [])
                      .filter((m) => (m.order_round ?? 1) === activeRound)
                      .map((m) => m.id)
                  );
                  if (senderType === 'CUSTOMER' && this.autoAnalyzeOnCustomerMsg) {
                    this.runAiAssist(true);
                  } else {
                    this.restoreOrRunAiForThread(detail);
                  }
                }
              });
            return;
          }

          const updatedMsgs = [...(this.activeConversation.messages || []), savedMsg];
          this.activeConversation = {
            ...this.activeConversation,
            messages: updatedMsgs,
            last_message_preview: savedMsg.message_text,
            last_message_at: savedMsg.sent_at
          };
          this.selectedMessageIds.add(savedMsg.id);

          if (senderType === 'CUSTOMER' && this.autoAnalyzeOnCustomerMsg) {
            this.runAiAssist(true);
          }
        },
        error: (err) => {
          this.sendingMessage = false;
          this.toastr.error(this.apiError.normalize(err, 'Không gửi được tin nhắn').message);
        }
      });
  }

  onConversationStatusChange(nextStatus: ConversationStatus): void {
    if (!this.activeConversation) {
      return;
    }
    const prevRound = this.getActiveRound(this.activeConversation);
    const payload: UpdateConversationStatusRequest = { status: nextStatus };
    this.conversationService
      .updateStatus(this.activeConversation.id, payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          if (res.data) {
            this.activeConversation = res.data;
            this.updateConversationSummaryInList(res.data);
            const nextRound = this.getActiveRound(res.data);
            if (nextRound !== prevRound) {
              this.lastSavedOrder = null;
              this.selectedMessageIds = new Set(
                (res.data.messages || [])
                  .filter((m) => (m.order_round ?? 1) === nextRound)
                  .map((m) => m.id)
              );
              this.restoreOrRunAiForThread(res.data);
            }
            if (this.statusFilter === 'ACTIVE' && (nextStatus === 'CLOSED' || nextStatus === 'CONVERTED_TO_ORDER')) {
              this.loadConversations(false);
            }
            this.toastr.success(`Đã chuyển trạng thái hội thoại sang ${this.getStatusLabel(nextStatus)}.`);
          }
        },
        error: (err) => {
          this.toastr.error(this.apiError.normalize(err, 'Không cập nhật được trạng thái').message);
        }
      });
  }

  // ─── Conversation Thread Creation Modal ──────────────────────────────────────
  openCreateModal(): void {
    this.newCustomerName = '';
    this.newChannel = 'PANCAKE';
    this.newInitialMessage = '';
    this.createModalOpen = true;
  }

  closeCreateModal(): void {
    this.createModalOpen = false;
  }

  createConversation(): void {
    if (!this.newCustomerName.trim() || !this.newInitialMessage.trim()) {
      this.toastr.warning('Vui lòng nhập tên khách hàng và tin nhắn mở đầu.');
      return;
    }
    this.creatingConversation = true;
    const payload: CreateConversationRequest = {
      channel: this.newChannel,
      customer_name: this.newCustomerName.trim(),
      initial_message: this.newInitialMessage.trim()
    };

    this.conversationService
      .createConversation(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.creatingConversation = false;
          this.createModalOpen = false;
          if (res.data) {
            const created = res.data;
            this.conversations = [created, ...this.conversations];
            this.activeConversation = created;
            this.selectedMessageIds = new Set((created.messages || []).map((m) => m.id));
            this.lastSavedOrder = null;
            this.toastr.success(`Đã tạo hội thoại với ${created.customer_name}.`);
            this.runAiAssist(true);
          }
        },
        error: (err) => {
          this.creatingConversation = false;
          this.toastr.error(this.apiError.normalize(err, 'Không tạo được phiên hội thoại').message);
        }
      });
  }

  // ─── Zone 3 Helpers: LLM + M3 + Normalizer ──────────────────────────────────
  applyProductAdviceToOrder(advice: ProductAdviceItemResponse): void {
    const existingIndex = this.draftLines.findIndex(
      (line) =>
        line.sku.toUpperCase() === advice.sku.toUpperCase() ||
        (!line.sku && line.raw_product_text === 'Sản phẩm áo')
    );
    const nextLine: EditableOrderLine = {
      sku: advice.sku,
      variant_id: null,
      category_code: advice.category_code,
      raw_product_text: advice.product_name,
      color: advice.color || '',
      size: advice.size || '',
      quantity: 1,
      unit_price_vnd: advice.price_vnd ?? null,
      sku_status: 'FOUND',
      out_of_stock: advice.in_stock === false,
      stock_warning: advice.in_stock === false ? advice.availability_note : null
    };

    if (existingIndex >= 0) {
      this.draftLines[existingIndex] = {
        ...this.draftLines[existingIndex],
        ...nextLine,
        quantity: this.draftLines[existingIndex].quantity || 1
      };
      this.syncLineVariantAndPrice(this.draftLines[existingIndex], !advice.price_vnd);
    } else {
      this.draftLines = [...this.draftLines, nextLine];
      this.syncLineVariantAndPrice(nextLine, !advice.price_vnd);
    }
    this.toastr.info(`Đã đưa ${advice.sku} (${advice.product_name}) vào đơn hàng nháp.`);
  }

  suggestQuestionForField(fieldKey: string, insertToComposer = false): void {
    const field = this.m3Extraction?.fields?.[fieldKey];
    if (!field) {
      return;
    }
    this.quickQuestionLoadingField = fieldKey;
    this.llmService
      .suggestQuestion({
        field: fieldKey,
        status: field.status,
        raw_value: field.value || undefined,
        customer_name: this.draftCustomerName || this.activeConversation?.customer_name,
        llm: this.buildLlmOptions()
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.quickQuestionLoadingField = null;
          if (res.data) {
            if (insertToComposer) {
              this.composerText = res.data.question;
              this.toastr.info('Đã chèn câu hỏi vào khung trả lời.');
            } else {
              this.quickSuggestedQuestion = res.data.question;
              this.quickQuestionProvider = res.data.provider_used;
            }
          }
        },
        error: (err) => {
          this.quickQuestionLoadingField = null;
          this.toastr.error(this.apiError.normalize(err, 'Không sinh được câu hỏi gợi ý').message);
        }
      });
  }

  get missingRequiredFields(): Array<{ key: string; label: string }> {
    if (!this.m3Extraction?.fields) {
      return [];
    }
    return this.requiredOrderKeys.filter((item) => {
      const f = this.m3Extraction?.fields?.[item.key];
      return !f || f.status !== 'FOUND';
    });
  }

  getChannelDisplayLabel(channel?: string | null): string {
    switch ((channel || '').toUpperCase()) {
      case 'FACEBOOK':
        return 'Facebook';
      case 'ZALO':
        return 'Zalo';
      case 'PANCAKE':
        return 'VOIE Shop';
      default:
        return channel || 'Trực tiếp';
    }
  }

  getCustomerInitial(name?: string | null): string {
    const clean = (name || '').trim();
    return clean ? clean.charAt(0).toUpperCase() : 'K';
  }

  onChatComposerKeydown(event: Event): void {
    const keyEvent = event as KeyboardEvent;
    if ((keyEvent.ctrlKey || keyEvent.metaKey) && keyEvent.key === 'Enter') {
      event.preventDefault();
      this.submitComposerMessage();
    }
  }

  runNormalizerTool(): void {
    const text = this.normalizerInput.trim();
    if (!text) {
      return;
    }
    this.normalizerLoading = true;
    this.llmService
      .normalize({
        text,
        use_llm: this.useLlm && this.selectedLlmProvider !== 'offline',
        llm: this.buildLlmOptions()
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.normalizerLoading = false;
          this.normalizerResult = res.data || null;
        },
        error: (err) => {
          this.normalizerLoading = false;
          this.toastr.error(this.apiError.normalize(err, 'Lỗi chuẩn hóa văn bản').message);
        }
      });
  }

  // ─── Zone 4: Draft Order Form + CRM Lookup ──────────────────────────────────
  private populateDraftFromM3(m3: MultiTurnExtractResponse, fallbackName: string): void {
    const fields = m3.fields || {};
    const refOrder = this.referencedOrder;
    const isPostOrderChange =
      Boolean(m3.exchange_intent_detected) ||
      Boolean(m3.return_intent_detected) ||
      this.llmAssist?.understood_intent === 'EXCHANGE_INTENT' ||
      this.llmAssist?.understood_intent === 'CHANGE_REQUEST';

    this.draftCustomerName =
      this.getFieldVal(fields['NAME']) ||
      (isPostOrderChange ? refOrder?.customer_name || '' : '') ||
      fallbackName ||
      '';
    const extractedPhone =
      this.getFieldVal(fields['PHONE']) ||
      (isPostOrderChange ? refOrder?.phone || '' : '');
    this.draftPhone = extractedPhone;
    this.draftShippingAddress =
      this.getFieldVal(fields['ADDR']) ||
      (isPostOrderChange ? refOrder?.shipping_address || '' : '');
    this.draftDeliveryTime = this.getFieldVal(fields['TIME']) || '';
    this.draftPriceNote = this.getFieldVal(fields['PRICE_NOTE']) || '';
    if (m3.return_intent_detected) {
      this.draftOrderNote = refOrder?.order_code
        ? `[TRẢ HÀNG] Khách yêu cầu trả hàng cho đơn #${refOrder.order_code}.`
        : '[CHÚ Ý] Khách yêu cầu trả hàng / hoàn đơn.';
    } else if (m3.exchange_intent_detected && refOrder?.order_code) {
      this.draftOrderNote = `Đổi mẫu từ đơn #${refOrder.order_code}`;
    } else {
      this.draftOrderNote = m3.cancel_intent_detected
        ? '[CHÚ Ý] Khách có dấu hiệu hủy/hoãn đơn trong hội thoại — kiểm tra kỹ trước khi chốt.'
        : '';
    }

    const fallbackItemSku =
      fields['ITEM']?.status === 'FOUND' && fields['ITEM']?.normalized_value
        ? String(fields['ITEM'].normalized_value)
        : '';
    const items = m3.line_items || [];
    if (items.length > 0) {
      this.draftLines = items.map((item) => ({
        sku: item.sku || fallbackItemSku,
        variant_id: item.variant_id || null,
        category_code: item.category_code || null,
        raw_product_text: item.raw_product_text || item.ITEM || 'Sản phẩm áo VOIE',
        color: item.ATTR_COLOR || '',
        size: item.ATTR_SIZE || '',
        quantity: item.QTY ?? 1,
        unit_price_vnd: item.unit_price_vnd ?? null,
        sku_status: item.ITEM_STATUS || 'FOUND',
        out_of_stock: Boolean(item.out_of_stock),
        stock_warning: item.stock_warning || null
      }));
    } else {
      this.draftLines = [
        {
          sku: fallbackItemSku,
          variant_id: null,
          category_code: null,
          raw_product_text: this.getFieldVal(fields['ITEM']) || '',
          color: this.getFieldVal(fields['ATTR_COLOR']) || '',
          size: this.getFieldVal(fields['ATTR_SIZE']) || '',
          quantity: this.parseNumberOrNull(fields['QTY']?.normalized_value) ?? 1,
          unit_price_vnd: null,
          sku_status: fields['ITEM']?.status || 'MISSING',
          out_of_stock: false,
          stock_warning: null
        }
      ];
    }

    for (const line of this.draftLines) {
      if (line.sku) {
        this.syncLineVariantAndPrice(line, !line.unit_price_vnd || line.unit_price_vnd <= 0);
      }
    }

    if (extractedPhone) {
      this.scheduleCrmLookup(extractedPhone);
    } else {
      this.matchedCrmCustomer = null;
    }
  }

  private resetDraftForm(fallbackName: string): void {
    this.draftCustomerName = fallbackName || '';
    this.draftPhone = '';
    this.draftShippingAddress = '';
    this.draftDeliveryTime = '';
    this.draftPriceNote = '';
    this.draftOrderNote = '';
    this.draftLines = [];
    this.matchedCrmCustomer = null;
  }

  onDraftPhoneChanged(phoneValue: string): void {
    this.draftPhone = phoneValue;
    this.scheduleCrmLookup(phoneValue);
  }

  private scheduleCrmLookup(rawPhone: string): void {
    if (this.crmLookupTimer) {
      clearTimeout(this.crmLookupTimer);
    }
    const cleaned = (rawPhone || '').replace(/[^0-9+]/g, '');
    if (cleaned.length < 9) {
      this.matchedCrmCustomer = null;
      return;
    }
    this.crmLookupTimer = setTimeout(() => {
      this.lookingUpCrm = true;
      this.customerService
        .lookupByPhone(cleaned)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (res) => {
            this.lookingUpCrm = false;
            this.matchedCrmCustomer = res.data || null;
          },
          error: () => {
            this.lookingUpCrm = false;
            this.matchedCrmCustomer = null;
          }
        });
    }, 250);
  }

  fillFromCrmCustomer(): void {
    if (!this.matchedCrmCustomer) {
      return;
    }
    if (this.matchedCrmCustomer.full_name) {
      this.draftCustomerName = this.matchedCrmCustomer.full_name;
    }
    if (this.matchedCrmCustomer.default_address && !this.draftShippingAddress.trim()) {
      this.draftShippingAddress = this.matchedCrmCustomer.default_address;
    }
    if (!this.draftPhone.trim()) {
      this.draftPhone = this.matchedCrmCustomer.phone;
    }
    this.toastr.info('Đã điền thông tin từ hồ sơ khách quen CRM.');
  }

  getCrmTierLabel(tier?: string | null): string {
    return getCustomerTierLabel(tier);
  }

  getCrmTierBadgeClass(tier?: string | null): string {
    return getCustomerTierBadgeClass(tier);
  }

  isVipCrmCustomer(tier?: string | null): boolean {
    return isVipCustomerTier(tier);
  }

  addEmptyOrderLine(): void {
    this.draftLines = [
      ...this.draftLines,
      {
        sku: '',
        variant_id: null,
        category_code: null,
        raw_product_text: '',
        color: '',
        size: '',
        quantity: 1,
        unit_price_vnd: null,
        sku_status: 'MISSING',
        out_of_stock: false,
        stock_warning: null
      }
    ];
  }

  removeOrderLine(index: number): void {
    this.draftLines = this.draftLines.filter((_, idx) => idx !== index);
  }

  onLineSkuSelected(line: EditableOrderLine, sku: string): void {
    line.sku = sku;
    line.variant_id = null;
    const prod = this.catalogProducts.find((p) => p.sku === sku);
    if (prod) {
      line.raw_product_text = prod.name;
      line.category_code = prod.category_code;
      line.sku_status = 'FOUND';
    } else if (!sku) {
      line.category_code = null;
      line.sku_status = 'MISSING';
    }
    this.syncLineVariantAndPrice(line, true);
  }

  onLineAttributeChanged(line: EditableOrderLine): void {
    this.syncLineVariantAndPrice(line, true);
  }

  onLineQuantityChanged(line: EditableOrderLine): void {
    this.syncLineVariantAndPrice(line, false);
  }

  getLineColorSuggestions(line: EditableOrderLine): string[] {
    const cleanSku = (line.sku || '').trim().toUpperCase();
    const variants = cleanSku ? this.variantsBySku[cleanSku] : null;
    if (variants && variants.length > 0) {
      const activeColors = getActiveColorNamesForVariants(variants, this.catalogColors);
      if (activeColors.length > 0) {
        return activeColors;
      }
    }
    return this.catalogColors.filter((c) => !c.ambiguous).map((c) => c.name);
  }

  getLineSizeSuggestions(line: EditableOrderLine): string[] {
    const cleanSku = (line.sku || '').trim().toUpperCase();
    const variants = cleanSku ? this.variantsBySku[cleanSku] : null;
    if (variants && variants.length > 0) {
      const activeSizes = getActiveSizesForVariants(variants);
      if (activeSizes.length > 0) {
        return activeSizes;
      }
    }
    return ['S', 'M', 'L', 'XL', 'XXL', 'FREESIZE'];
  }

  private ensureSkuVariantsLoaded(sku: string, onReady: (variants: ProductVariantResponse[]) => void): void {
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

  private syncLineVariantAndPrice(line: EditableOrderLine, overwritePrice: boolean): void {
    const cleanSku = (line.sku || '').trim().toUpperCase();
    if (!cleanSku) {
      line.variant_id = null;
      if (overwritePrice) {
        line.unit_price_vnd = null;
      }
      line.out_of_stock = false;
      line.stock_warning = null;
      return;
    }
    this.ensureSkuVariantsLoaded(cleanSku, (variants) => {
      if ((line.sku || '').trim().toUpperCase() !== cleanSku) {
        return;
      }
      const res = resolveOrderLineVariantMatch(
        line.color,
        line.size,
        line.quantity,
        variants,
        this.catalogColors
      );
      line.variant_id = res.matchedVariant?.id ?? null;
      line.out_of_stock = res.outOfStock;
      line.stock_warning = res.stockWarning;
      if (overwritePrice && res.suggestedPriceVnd != null) {
        line.unit_price_vnd = res.suggestedPriceVnd;
      }
    });
  }

  get estimatedDraftTotalVnd(): number {
    return this.draftLines.reduce((sum, line) => {
      const qty = line.quantity && line.quantity > 0 ? line.quantity : 0;
      const price = line.unit_price_vnd && line.unit_price_vnd > 0 ? line.unit_price_vnd : 0;
      return sum + qty * price;
    }, 0);
  }

  get referencedOrder(): ReferencedOrderContextResponse | null {
    if (this.llmAssist?.referenced_order?.order_code || this.llmAssist?.referenced_order?.order_id) {
      return this.llmAssist.referenced_order;
    }
    if (this.activeConversation?.previous_draft_order_code || this.activeConversation?.previous_draft_order_id) {
      return {
        order_id: this.activeConversation.previous_draft_order_id,
        order_code: this.activeConversation.previous_draft_order_code,
        status: this.activeConversation.previous_draft_order_status || null,
        items_summary: this.activeConversation.previous_order_summary || null,
        customer_name: this.activeConversation.previous_customer_name || null,
        phone: this.activeConversation.previous_phone || null,
        shipping_address: this.activeConversation.previous_shipping_address || null
      };
    }
    return null;
  }

  get isExchangeMode(): boolean {
    const ref = this.referencedOrder;
    const action = ref?.suggested_action;
    if (action === 'EXCHANGE_ORDER' || action === 'UPDATE_ORDER') {
      return true;
    }
    return Boolean(
      ref?.order_id &&
        (this.m3Extraction?.exchange_intent_detected ||
          this.llmAssist?.understood_intent === 'EXCHANGE_INTENT') &&
        this.draftLines.length > 0
    );
  }

  handleReferencedOrderStatusAction(targetStatus: OrderStatus): void {
    const ref = this.referencedOrder;
    if (!ref?.order_id || !this.activeConversation || this.processingReferencedOrder) {
      return;
    }
    const reason =
      targetStatus === 'RETURN_REQUESTED'
        ? 'Khách nhắn yêu cầu trả/đổi hàng qua Pancake AI'
        : targetStatus === 'RETURNED'
          ? 'Xác nhận trả hàng & hoàn tồn kho từ Pancake AI'
          : 'Khách yêu cầu hủy đơn qua Pancake AI';

    this.processingReferencedOrder = true;
    this.draftOrderService
      .reviewOrder(ref.order_id, { status: targetStatus, note: reason })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.processingReferencedOrder = false;
          if (res.data) {
            this.lastSavedOrder = res.data;
            if (this.llmAssist?.referenced_order) {
              this.llmAssist = {
                ...this.llmAssist,
                referenced_order: {
                  ...this.llmAssist.referenced_order,
                  status: res.data.status,
                  suggested_action: 'NONE'
                }
              };
            }
          }
          this.loadConversations(false);
          if (this.activeConversation) {
            this.selectConversation(this.activeConversation);
          }
          this.toastr.success(`Đã cập nhật đơn #${ref.order_code} sang trạng thái ${this.getLinkedOrderLabel(targetStatus)}.`);
        },
        error: (err) => {
          this.processingReferencedOrder = false;
          this.toastr.error(this.apiError.normalize(err, 'Không cập nhật được trạng thái đơn liên kết').message);
        }
      });
  }

  submitDraftOrder(): void {
    const payload = this.buildDraftOrderPayload();
    if (!payload || !this.activeConversation) {
      return;
    }

    const ref = this.referencedOrder;
    const useExchangeEndpoint = this.isExchangeMode && Boolean(ref?.order_id);
    this.savingOrder = true;
    this.orderSaveError = emptyUiError();

    const request$ = useExchangeEndpoint && ref?.order_id
      ? this.draftOrderService.exchangeOrder(ref.order_id, payload)
      : this.draftOrderService.createDraftOrder(payload);

    request$
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.savingOrder = false;
          this.lastSavedOrder = res.data || null;
          if (this.lastSavedOrder && this.activeConversation) {
            this.activeConversation = {
              ...this.activeConversation,
              status: 'CONVERTED_TO_ORDER',
              linked_draft_order_id: this.lastSavedOrder.id,
              linked_draft_order_code: this.lastSavedOrder.order_code,
              linked_draft_order_status: this.lastSavedOrder.status,
              unread_count: 0
            };
            this.updateConversationSummaryInList(this.activeConversation);
            if (this.statusFilter === 'ACTIVE') {
              this.loadConversations(false);
            }
            this.conversationService.notifyConversationUpdated(this.activeConversation.id);
            this.toastr.success(
              useExchangeEndpoint
                ? `Đã xử lý đổi mẫu sang đơn ${this.lastSavedOrder.order_code}!`
                : `Đã tạo đơn hàng nháp ${this.lastSavedOrder.order_code}!`
            );
          }
        },
        error: (err) => {
          this.savingOrder = false;
          this.orderSaveError = toUiError(
            this.apiError.normalize(err, useExchangeEndpoint ? 'Không xử lý được đổi đơn' : 'Không lưu được đơn hàng nháp')
          );
        }
      });
  }

  private buildDraftOrderPayload(): CreateDraftOrderRequest | null {
    if (!this.activeConversation) {
      this.toastr.warning('Vui lòng chọn một phiên hội thoại trước.');
      return null;
    }
    const validLines = this.draftLines.filter(
      (line) => line.raw_product_text.trim().length > 0 || line.sku.trim().length > 0
    );
    if (validLines.length === 0) {
      this.toastr.warning('Đơn hàng nháp cần ít nhất 1 dòng sản phẩm.');
      return null;
    }

    const joinedRawMessage = this.buildJoinedConversationText();
    const itemRequests: DraftOrderItemRequest[] = validLines.map((line) => ({
      sku: line.sku.trim() || null,
      variant_id: line.variant_id || null,
      category_code: line.category_code || null,
      raw_product_text: line.raw_product_text.trim() || line.sku.trim(),
      quantity: line.quantity && line.quantity > 0 ? line.quantity : null,
      unit_price_vnd: line.unit_price_vnd,
      color: line.color.trim() || null,
      size: line.size.trim() || null,
      sku_status: line.sku.trim() ? 'FOUND' : line.sku_status
    }));

    const evidenceSpans = this.buildSafeEvidenceSpans(joinedRawMessage);

    return {
      raw_message: joinedRawMessage,
      customer_name: this.draftCustomerName.trim() || null,
      phone: this.draftPhone.trim() || null,
      shipping_address: this.draftShippingAddress.trim() || null,
      delivery_time: this.draftDeliveryTime.trim() || null,
      price_note: this.draftPriceNote.trim() || null,
      order_note: this.draftOrderNote.trim() || null,
      extraction_engine: 'M3_hybrid_ner_norm',
      source_conversation_id: this.activeConversation.id,
      items: itemRequests,
      evidence_spans: evidenceSpans
    };
  }

  getActiveRound(conv?: ConversationSessionResponse | null): number {
    return conv?.current_order_round && conv.current_order_round > 0 ? conv.current_order_round : 1;
  }

  isPreviousRoundMessage(msg: ConversationMessageResponse): boolean {
    return (msg.order_round ?? 1) < this.getActiveRound(this.activeConversation);
  }

  get isConversationClosed(): boolean {
    return this.activeConversation?.status === 'CLOSED';
  }

  private buildJoinedConversationText(): string {
    const activeRound = this.getActiveRound(this.activeConversation);
    const msgs = (this.activeConversation?.messages || []).filter(
      (m) =>
        (m.order_round ?? 1) === activeRound &&
        (this.selectedMessageIds.size === 0 || this.selectedMessageIds.has(m.id))
    );
    const joined = msgs.map((m) => m.message_text.trim()).filter(Boolean).join('\n');
    return joined || 'Đơn hàng tạo từ Chốt đơn Pancake';
  }

  private buildSafeEvidenceSpans(rawMessage: string): EvidenceSpanRequest[] {
    return buildEvidenceSpansHelper(this.m3Extraction, rawMessage);
  }

  getSpanLabel(label?: string | null): string {
    switch ((label || '').toUpperCase()) {
      case 'ITEM':
        return 'Sản phẩm';
      case 'ATTR_COLOR':
        return 'Màu sắc';
      case 'ATTR_SIZE':
        return 'Kích cỡ';
      case 'QTY':
        return 'Số lượng';
      case 'NAME':
        return 'Tên khách';
      case 'PHONE':
        return 'Số điện thoại';
      case 'ADDR':
        return 'Địa chỉ';
      case 'TIME':
        return 'Thời gian giao';
      case 'PRICE_NOTE':
        return 'Ghi chú giá/ship';
      default:
        return label || 'Thông tin';
    }
  }

  // ─── Presentation Helpers ───────────────────────────────────────────────────
  private buildLlmOptions(): LlmOptionsRequest | undefined {
    if (this.selectedLlmProvider === 'offline') {
      return { provider: 'offline' };
    }
    if (this.selectedLlmProvider === 'auto') {
      return this.preferencesService.buildLlmOptions();
    }
    return this.preferencesService.buildLlmOptions({ llmProvider: this.selectedLlmProvider });
  }

  private updateConversationSummaryInList(updated: ConversationSessionResponse): void {
    const exists = this.conversations.some((c) => c.id === updated.id);
    if (!exists) {
      return;
    }
    this.conversations = this.conversations.map((c) =>
      c.id === updated.id ? { ...c, ...updated } : c
    );
  }

  getTurnExtraction(turnId: string): TurnExtractionResponse | null {
    return this.m3Extraction?.turns?.find((t) => t.id === turnId) || null;
  }

  getFieldResult(key: string): FieldResultResponse | null {
    return this.m3Extraction?.fields?.[key] || null;
  }

  getFieldStatusClass(status?: FieldStatus | null): string {
    return getFieldStatusBadgeClass(status);
  }

  getFieldStatusLabel(status?: FieldStatus | null): string {
    return getFieldStatusLabelHelper(status);
  }

  getStatusBadgeClass(status?: ConversationStatus | null): string {
    return getConversationStatusBadgeClass(status);
  }

  getStatusLabel(status?: ConversationStatus | null): string {
    return getConversationStatusLabel(status);
  }

  getLinkedOrderStatus(conv?: ConversationSessionResponse | null): OrderStatus | null {
    if (!conv) {
      return null;
    }
    if (this.lastSavedOrder && conv.linked_draft_order_id === this.lastSavedOrder.id) {
      return this.lastSavedOrder.status;
    }
    return conv.linked_draft_order_status ?? null;
  }

  getLinkedOrderBadgeClass(orderStatus?: OrderStatus | null): string {
    return getLinkedOrderBadgeClassHelper(orderStatus);
  }

  getLinkedOrderLabel(orderStatus?: OrderStatus | null): string {
    return getLinkedOrderLabelHelper(orderStatus);
  }

  getLinkedOrderAlertClass(orderStatus?: OrderStatus | null): string {
    return getLinkedOrderAlertClassHelper(orderStatus);
  }

  private getFieldVal(field?: FieldResultResponse): string {
    if (!field || field.status === 'MISSING') {
      return '';
    }
    if (field.normalized_value !== null && field.normalized_value !== undefined && typeof field.normalized_value !== 'object') {
      const str = String(field.normalized_value).trim();
      if (str && field.status === 'FOUND') {
        return str;
      }
    }
    return (field.value || '').trim();
  }

  private parseNumberOrNull(raw: unknown): number | null {
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      return raw;
    }
    if (typeof raw === 'string' && /^\d+$/.test(raw.trim())) {
      return Number(raw.trim());
    }
    return null;
  }
}
