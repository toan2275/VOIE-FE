import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, interval, takeUntil } from 'rxjs';
import {
  CreateSalePostRequest,
  UpdateSalePostRequest
} from '../../dto/request/Post/SalePostRequest';
import { ColorResponse, ProductResponse } from '../../dto/response/Catalog/CatalogResponse';
import { ProductVariantResponse } from '../../dto/response/Catalog/VariantResponse';
import {
  ChannelStatusSummaryResponse,
  PostCommentResponse,
  SalePostResponse
} from '../../dto/response/Post/SalePostResponse';
import {
  DEFAULT_CATALOG_PAGE_SIZE,
  UiErrorState,
  checkSelectionAgainstVariants,
  collectUniqueColorImages,
  computeNextPostCode,
  emptyUiError,
  formatActiveVariantLabels,
  formatVnd,
  resolvePostImages,
  toUiError
} from '../../helper/catalog-utils';
import {
  getCommentIntentBadgeClass,
  getCommentIntentLabel,
  getPlatformLabel as getPlatformLabelHelper,
  getPostStatusBadgeClass as getPostStatusBadgeClassHelper,
  getPostStatusLabel as getPostStatusLabelHelper,
  getReplyStatusBadgeClass as getReplyStatusBadgeClassHelper,
  getReplyStatusLabel as getReplyStatusLabelHelper
} from '../../helper/status-display-utils';
import { CommentIntent } from '../../helper/enums/CommentIntent';
import { CommentReplyStatus } from '../../helper/enums/CommentReplyStatus';
import { PostPlatform } from '../../helper/enums/PostPlatform';
import { PostStatus } from '../../helper/enums/PostStatus';
import { AuthService } from '../../service/AuthService/auth-service.service';
import { CatalogService } from '../../service/CatalogService/catalog.service';
import { CatalogVariantService } from '../../service/CatalogVariantService/catalog-variant.service';
import { ConversationInboxService } from '../../service/ConversationService/conversation-inbox.service';
import { SalePostService } from '../../service/SalePostService/sale-post.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';

export type PostQueueFilter = 'ALL' | 'PENDING' | 'HAS_ORDERS' | 'PROCESSED';

@Component({
  selector: 'app-sale-posts',
  templateUrl: './sale-posts.component.html',
  styleUrls: ['./sale-posts.component.css']
})
export class SalePostsComponent implements OnInit, OnDestroy {
  readonly formatCurrency = formatVnd;
  readonly getPostImages = resolvePostImages;
  readonly platforms: PostPlatform[] = ['INTERNAL', 'FACEBOOK', 'MULTI_CHANNEL'];
  readonly statuses: PostStatus[] = ['PUBLISHED', 'DRAFT', 'ARCHIVED'];
  readonly intents: CommentIntent[] = [
    'ORDER_INTENT',
    'PRODUCT_INQUIRY',
    'RETURN_INTENT',
    'EXCHANGE_INTENT',
    'CANCEL_INTENT',
    'OUT_OF_CATALOG',
    'GENERAL_CHAT'
  ];
  readonly replyStatuses: CommentReplyStatus[] = ['DRAFT_GENERATED', 'PENDING', 'REPLIED', 'SKIPPED', 'FAILED'];
  readonly queueTabs: Array<{ key: PostQueueFilter; label: string }> = [
    { key: 'ALL', label: 'Tất cả bài đăng' },
    { key: 'PENDING', label: 'Chờ xử lý' },
    { key: 'HAS_ORDERS', label: 'Có đơn hàng' },
    { key: 'PROCESSED', label: 'Đã xử lý' }
  ];

  canWritePost = false;
  canWriteComment = false;
  canCreateOrder = false;
  canEscalateInbox = false;
  canManageChannels = false;

  channelStatus: ChannelStatusSummaryResponse | null = null;

  loadingPosts = false;
  postsError: UiErrorState = emptyUiError();
  posts: SalePostResponse[] = [];
  totalPosts = 0;
  postsPage = 0;
  readonly postsPageSize = DEFAULT_CATALOG_PAGE_SIZE;

  queueFilter: PostQueueFilter = 'ALL';
  filterStatus: PostStatus | '' = '';
  filterPlatform: PostPlatform | '' = '';

  selectedPost: SalePostResponse | null = null;
  selectedComment: PostCommentResponse | null = null;
  postContentExpanded = false;
  catalogProducts: ProductResponse[] = [];
  catalogColors: ColorResponse[] = [];
  selectedPostVariants: ProductVariantResponse[] = [];
  loadingSelectedPostVariants = false;
  loadedVariantsSku: string | null = null;

  // Comments panel state
  loadingComments = false;
  commentsError: UiErrorState = emptyUiError();
  comments: PostCommentResponse[] = [];
  totalComments = 0;
  commentsPage = 0;
  readonly commentsPageSize = 20;
  commentIntentFilter: CommentIntent | '' = '';
  commentReplyStatusFilter: CommentReplyStatus | '' = '';

  // Reply drafts & per-comment actions
  replyDrafts: Record<string, string> = {};
  regenerateProvider: Record<string, '' | 'gemini' | 'openai' | 'offline'> = {};
  commentActionBusy: Record<string, boolean> = {};
  creatingOrderForCommentId: string | null = null;
  escalatingCommentId: string | null = null;

  // Create / edit post modal
  postModalOpen = false;
  editingPost: SalePostResponse | null = null;
  savingPost = false;
  postModalPreviewImages: string[] = [];
  postFormError: UiErrorState = emptyUiError();
  postForm: FormGroup;

  // Sync & Delete post state
  syncingFacebook = false;
  deleteModalOpen = false;
  deletingPost = false;
  postPendingDelete: SalePostResponse | null = null;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private salePostService: SalePostService,
    private conversationService: ConversationInboxService,
    private catalogService: CatalogService,
    private catalogVariantService: CatalogVariantService,
    private apiError: ApiErrorService,
    private toastr: ToastrService
  ) {
    this.postForm = this.fb.group({
      post_code: [{ value: '', disabled: true }, [Validators.maxLength(32)]],
      external_post_id: ['', [Validators.maxLength(100)]],
      platform: ['INTERNAL', [Validators.required]],
      product_sku: [''],
      title: ['', [Validators.required, Validators.maxLength(200)]],
      content: ['', [Validators.required, Validators.maxLength(4000)]],
      price_vnd: [null, [Validators.min(0)]],
      auto_reply_enabled: [true],
      auto_create_order_enabled: [true],
      status: ['PUBLISHED', [Validators.required]],
      publish_to_facebook: [false]
    });
  }

  ngOnInit(): void {
    this.authService.authState$
      .pipe(takeUntil(this.destroy$))
      .subscribe((state) => {
        const perms = state.permissions || [];
        this.canWritePost = perms.includes('PERM_POST_WRITE');
        this.canWriteComment = perms.includes('PERM_COMMENT_WRITE');
        this.canCreateOrder = perms.includes('PERM_ORDER_CREATE');
        this.canEscalateInbox = perms.includes('PERM_ORDER_EXTRACT') || perms.includes('PERM_COMMENT_WRITE');
        this.canManageChannels = perms.includes('PERM_ADMIN_MANAGE');
      });

    this.loadChannelStatus();
    this.loadCatalogProducts();
    this.loadCatalogColors();
    this.loadPosts(true);

    this.salePostService.syncEvents$
      .pipe(takeUntil(this.destroy$))
      .subscribe((updatedPostId) => {
        if (this.selectedPost?.id === updatedPostId) {
          this.silentRefreshComments();
        }
        this.silentRefreshPosts();
      });

    interval(5000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
          return;
        }
        if (this.postModalOpen || this.hasActiveReplyEditOrBusyAction()) {
          return;
        }
        this.silentRefreshPosts();
        if (this.selectedPost) {
          this.silentRefreshComments();
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get totalPostsPages(): number {
    return Math.max(1, Math.ceil(this.totalPosts / this.postsPageSize));
  }

  get totalCommentsPages(): number {
    return Math.max(1, Math.ceil(this.totalComments / this.commentsPageSize));
  }

  loadChannelStatus(): void {
    this.salePostService.getChannelStatusSummary().subscribe({
      next: (res) => {
        this.channelStatus = res.data ?? null;
      },
      error: () => {
        this.channelStatus = null;
      }
    });
  }

  loadCatalogProducts(): void {
    this.catalogService.searchProducts('', '', 0, 100, true).subscribe({
      next: (res) => {
        this.catalogProducts = res.data?.content ?? [];
      },
      error: () => {
        this.catalogProducts = [];
      }
    });
  }

  loadCatalogColors(): void {
    this.catalogService.getOverview().subscribe({
      next: (res) => {
        this.catalogColors = res.data?.colors ?? [];
      },
      error: () => void 0
    });
  }

  loadSelectedPostVariants(sku: string | null | undefined): void {
    const cleanSku = (sku || '').trim();
    if (!cleanSku) {
      this.selectedPostVariants = [];
      this.loadedVariantsSku = null;
      this.loadingSelectedPostVariants = false;
      return;
    }
    this.loadingSelectedPostVariants = true;
    this.catalogVariantService.getVariantsBySku(cleanSku).subscribe({
      next: (res) => {
        if (this.selectedPost?.product_sku !== cleanSku) {
          return;
        }
        this.loadingSelectedPostVariants = false;
        this.selectedPostVariants = res.data ?? [];
        this.loadedVariantsSku = cleanSku;
      },
      error: () => {
        if (this.selectedPost?.product_sku !== cleanSku) {
          return;
        }
        this.loadingSelectedPostVariants = false;
        this.selectedPostVariants = [];
        this.loadedVariantsSku = cleanSku;
      }
    });
  }

  loadPosts(autoSelectFirst = false): void {
    this.loadingPosts = true;
    this.postsError = emptyUiError();

    this.salePostService
      .getPosts(this.filterStatus, this.filterPlatform, this.postsPage, this.postsPageSize, this.queueFilter)
      .subscribe({
        next: (res) => {
          this.loadingPosts = false;
          this.posts = res.data?.content ?? [];
          this.totalPosts = res.data?.total_elements ?? this.posts.length;

          if (this.selectedPost) {
            const updated = this.posts.find((p) => p.id === this.selectedPost!.id);
            if (updated) {
              this.selectedPost = updated;
            } else if (autoSelectFirst && this.posts.length > 0) {
              this.selectPost(this.posts[0]);
            } else if (this.posts.length === 0) {
              this.selectedPost = null;
              this.selectedComment = null;
              this.comments = [];
              this.totalComments = 0;
            }
          } else if (autoSelectFirst && this.posts.length > 0) {
            this.selectPost(this.posts[0]);
          }
        },
        error: (err) => {
          this.loadingPosts = false;
          this.postsError = toUiError(this.apiError.normalize(err, 'Không tải được danh sách bài đăng bán áo'));
        }
      });
  }

  setQueueFilter(queue: PostQueueFilter): void {
    if (this.queueFilter === queue) {
      return;
    }
    this.queueFilter = queue;
    this.postsPage = 0;
    this.loadPosts(true);
  }

  onPostsFilterChange(): void {
    this.postsPage = 0;
    this.loadPosts(true);
  }

  goToPostsPage(nextPage: number): void {
    if (nextPage < 0 || nextPage >= this.totalPostsPages || nextPage === this.postsPage) {
      return;
    }
    this.postsPage = nextPage;
    this.loadPosts(true);
  }

  selectPost(post: SalePostResponse): void {
    this.selectedPost = post;
    this.selectedComment = null;
    this.postContentExpanded = false;
    this.commentsPage = 0;
    this.loadSelectedPostVariants(post.product_sku);
    this.loadComments();
  }

  togglePostContentExpanded(): void {
    this.postContentExpanded = !this.postContentExpanded;
  }

  getAuthorInitial(name: string | null | undefined): string {
    if (!name || !name.trim()) {
      return 'K';
    }
    return name.trim().charAt(0).toUpperCase();
  }

  getIntentExplanation(comment: PostCommentResponse): string {
    switch (comment.intent) {
      case 'ORDER_INTENT':
        return 'Khách có nhu cầu đặt mua sản phẩm';
      case 'PRODUCT_INQUIRY':
        return 'Khách đang hỏi giá, màu sắc, size hoặc phí ship';
      case 'CANCEL_INTENT':
        return 'Khách yêu cầu hủy hoặc ngưng đơn đã đặt';
      case 'RETURN_INTENT':
        return 'Khách yêu cầu trả hàng / hoàn đơn';
      case 'EXCHANGE_INTENT':
        return 'Khách muốn đổi sang mẫu áo hoặc phân loại khác';
      case 'OUT_OF_CATALOG':
        return 'Khách hỏi mặt hàng ngoài danh mục áo của VOIE';
      default:
        return 'Bình luận tương tác chung dưới bài viết';
    }
  }

  selectComment(comment: PostCommentResponse): void {
    this.selectedComment = comment;
    if (this.replyDrafts[comment.id] === undefined) {
      this.replyDrafts[comment.id] = comment.ai_reply_text ?? '';
    }
    if (!this.regenerateProvider[comment.id]) {
      this.regenerateProvider[comment.id] = '';
    }
  }

  loadComments(): void {
    if (!this.selectedPost) {
      return;
    }
    this.loadingComments = true;
    this.commentsError = emptyUiError();

    this.salePostService
      .getComments(
        this.selectedPost.id,
        this.commentReplyStatusFilter,
        this.commentIntentFilter,
        this.commentsPage,
        this.commentsPageSize
      )
      .subscribe({
        next: (res) => {
          this.loadingComments = false;
          this.comments = res.data?.content ?? [];
          this.totalComments = res.data?.total_elements ?? this.comments.length;
          this.syncDraftBuffers();
          this.reconcileSelectedComment();
        },
        error: (err) => {
          this.loadingComments = false;
          this.commentsError = toUiError(this.apiError.normalize(err, 'Không tải được danh sách bình luận'));
        }
      });
  }

  private reconcileSelectedComment(): void {
    if (this.comments.length === 0) {
      this.selectedComment = null;
      return;
    }
    if (this.selectedComment) {
      const updated = this.comments.find((c) => c.id === this.selectedComment!.id);
      if (updated) {
        this.selectedComment = updated;
        return;
      }
    }
    this.selectComment(this.comments[0]);
  }

  private silentRefreshPosts(): void {
    if (this.loadingPosts) {
      return;
    }
    this.salePostService
      .getPosts(this.filterStatus, this.filterPlatform, this.postsPage, this.postsPageSize, this.queueFilter)
      .subscribe({
        next: (res) => {
          const freshPosts = res.data?.content ?? [];
          this.posts = freshPosts;
          this.totalPosts = res.data?.total_elements ?? freshPosts.length;
          if (this.selectedPost) {
            const match = freshPosts.find((p) => p.id === this.selectedPost!.id);
            if (match) {
              this.selectedPost = match;
            }
          }
        },
        error: () => void 0
      });
  }

  private silentRefreshComments(): void {
    if (!this.selectedPost || this.loadingComments || this.hasActiveReplyEditOrBusyAction()) {
      return;
    }
    const postId = this.selectedPost.id;
    this.salePostService
      .getComments(
        postId,
        this.commentReplyStatusFilter,
        this.commentIntentFilter,
        this.commentsPage,
        this.commentsPageSize
      )
      .subscribe({
        next: (res) => {
          if (this.selectedPost?.id !== postId) {
            return;
          }
          this.comments = res.data?.content ?? [];
          this.totalComments = res.data?.total_elements ?? this.comments.length;
          this.syncDraftBuffers(true);
          this.reconcileSelectedComment();
        },
        error: () => void 0
      });
  }

  private syncDraftBuffers(preserveUnsavedDraft = false): void {
    for (const c of this.comments) {
      const hasBusyAction = !!this.commentActionBusy[c.id];
      const existingDraft = this.replyDrafts[c.id];
      if (!preserveUnsavedDraft || existingDraft === undefined || !hasBusyAction) {
        if (
          !preserveUnsavedDraft ||
          existingDraft === undefined ||
          existingDraft === (c.ai_reply_text ?? '') ||
          c.reply_status === 'REPLIED'
        ) {
          this.replyDrafts[c.id] = c.ai_reply_text ?? '';
        }
      }
      if (!this.regenerateProvider[c.id]) {
        this.regenerateProvider[c.id] = '';
      }
    }
  }

  private hasActiveReplyEditOrBusyAction(): boolean {
    if (
      this.creatingOrderForCommentId !== null ||
      this.escalatingCommentId !== null ||
      Object.values(this.commentActionBusy).some(Boolean)
    ) {
      return true;
    }
    return this.comments.some((c) => {
      if (c.reply_status === 'REPLIED') {
        return false;
      }
      const draft = this.replyDrafts[c.id];
      return draft !== undefined && draft !== (c.ai_reply_text ?? '');
    });
  }

  onCommentFilterChange(): void {
    this.commentsPage = 0;
    this.loadComments();
  }

  goToCommentsPage(nextPage: number): void {
    if (nextPage < 0 || nextPage >= this.totalCommentsPages || nextPage === this.commentsPage) {
      return;
    }
    this.commentsPage = nextPage;
    this.loadComments();
  }

  get isFacebookPlatform(): boolean {
    return this.postForm.get('platform')?.value !== 'INTERNAL';
  }

  openCreatePostModal(): void {
    this.editingPost = null;
    this.postModalPreviewImages = [];
    this.postFormError = emptyUiError();
    this.postForm.get('post_code')?.disable();
    const initialPostCode = computeNextPostCode('', this.posts.map((p) => p.post_code));
    this.postForm.reset({
      post_code: initialPostCode,
      external_post_id: '',
      platform: 'INTERNAL',
      product_sku: '',
      title: '',
      content: '',
      price_vnd: null,
      auto_reply_enabled: true,
      auto_create_order_enabled: true,
      status: 'PUBLISHED',
      publish_to_facebook: false
    });
    this.postModalOpen = true;
  }

  onPostPlatformChange(platform: PostPlatform): void {
    if (platform === 'INTERNAL') {
      this.postForm.patchValue({ external_post_id: '', publish_to_facebook: false }, { emitEvent: false });
    }
  }

  onPostSkuChange(sku: string): void {
    const cleanSku = (sku || '').trim();
    if (!this.editingPost) {
      const nextCode = computeNextPostCode(cleanSku, this.posts.map((p) => p.post_code));
      this.postForm.get('post_code')?.setValue(nextCode, { emitEvent: false });
    }
    if (!cleanSku) {
      this.postModalPreviewImages = [];
      return;
    }
    this.syncFromCatalogVariants(cleanSku);
  }

  private syncFromCatalogVariants(sku: string): void {
    this.catalogVariantService
      .getVariantsBySku(sku)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          if (this.postForm.get('product_sku')?.value !== sku) {
            return;
          }
          const variants = res.data ?? [];
          this.postModalPreviewImages = collectUniqueColorImages(variants);

          const activePriced = variants.filter((v) => v.active && (v.price_vnd ?? 0) > 0);
          const candidates = activePriced.length > 0
            ? activePriced
            : variants.filter((v) => (v.price_vnd ?? 0) > 0);
          if (candidates.length > 0) {
            const minPrice = Math.min(...candidates.map((v) => v.price_vnd));
            this.postForm.get('price_vnd')?.setValue(minPrice, { emitEvent: false });
          }
        },
        error: () => {
          this.postModalPreviewImages = [];
        }
      });
  }

  openEditPostModal(post: SalePostResponse, event?: Event): void {
    event?.stopPropagation();
    this.editingPost = post;
    this.postModalPreviewImages = resolvePostImages(post);
    this.postFormError = emptyUiError();
    this.postForm.get('post_code')?.disable();
    this.postForm.reset({
      post_code: post.post_code,
      external_post_id: post.external_post_id ?? '',
      platform: post.platform,
      product_sku: post.product_sku ?? '',
      title: post.title,
      content: post.content,
      price_vnd: post.price_vnd ?? null,
      auto_reply_enabled: post.auto_reply_enabled,
      auto_create_order_enabled: post.auto_create_order_enabled,
      status: post.status,
      publish_to_facebook: false
    });
    this.postModalOpen = true;
  }

  closePostModal(): void {
    this.postModalOpen = false;
    this.editingPost = null;
    this.postModalPreviewImages = [];
  }

  submitPostModal(): void {
    if (this.postForm.invalid) {
      this.postForm.markAllAsTouched();
      return;
    }
    const raw = this.postForm.getRawValue();
    const cleanPrice = raw.price_vnd === '' || raw.price_vnd === null ? null : Number(raw.price_vnd);

    this.savingPost = true;
    this.postFormError = emptyUiError();

    if (this.editingPost) {
      const payload: UpdateSalePostRequest = {
        external_post_id: raw.external_post_id?.trim() || '',
        platform: raw.platform,
        product_sku: raw.product_sku?.trim() || '',
        title: raw.title.trim(),
        content: raw.content.trim(),
        price_vnd: cleanPrice,
        auto_reply_enabled: !!raw.auto_reply_enabled,
        auto_create_order_enabled: !!raw.auto_create_order_enabled,
        status: raw.status
      };
      this.salePostService.updatePost(this.editingPost.id, payload).subscribe({
        next: (res) => {
          this.savingPost = false;
          this.closePostModal();
          this.toastr.success('Đã cập nhật bài đăng bán áo.');
          if (res.data && this.selectedPost?.id === res.data.id) {
            this.selectedPost = res.data;
            this.loadSelectedPostVariants(res.data.product_sku);
          }
          this.loadPosts(false);
        },
        error: (err) => {
          this.savingPost = false;
          this.postFormError = toUiError(this.apiError.normalize(err, 'Không thể cập nhật bài đăng'));
        }
      });
    } else {
      const payload: CreateSalePostRequest = {
        post_code: raw.post_code?.trim() || undefined,
        external_post_id: raw.external_post_id?.trim() || undefined,
        platform: raw.platform,
        product_sku: raw.product_sku?.trim() || undefined,
        title: raw.title.trim(),
        content: raw.content.trim(),
        price_vnd: cleanPrice,
        auto_reply_enabled: !!raw.auto_reply_enabled,
        auto_create_order_enabled: !!raw.auto_create_order_enabled,
        status: raw.status,
        publish_to_facebook:
          raw.platform !== 'INTERNAL' && !raw.external_post_id?.trim() ? !!raw.publish_to_facebook : false
      };
      this.salePostService.createPost(payload).subscribe({
        next: (res) => {
          this.savingPost = false;
          this.closePostModal();
          this.toastr.success(
            payload.publish_to_facebook ? 'Đã đăng bài mới lên Facebook và lưu vào VOIE.' : 'Đã tạo bài đăng mới.'
          );
          if (res.data) {
            this.selectPost(res.data);
          }
          this.loadPosts(false);
        },
        error: (err) => {
          this.savingPost = false;
          this.postFormError = toUiError(this.apiError.normalize(err, 'Không thể tạo bài đăng mới'));
        }
      });
    }
  }

  syncFromFacebook(): void {
    this.syncingFacebook = true;
    this.salePostService.syncFromFacebook().subscribe({
      next: (res) => {
        this.syncingFacebook = false;
        this.toastr.success(res.data?.message || 'Đã đồng bộ bài viết và bình luận từ Facebook.');
        this.loadChannelStatus();
        this.loadPosts(true);
      },
      error: (err) => {
        this.syncingFacebook = false;
        this.toastr.error(
          this.apiError.normalize(err, 'Không đồng bộ được dữ liệu từ Facebook Fanpage').message
        );
      }
    });
  }

  openDeletePostModal(post: SalePostResponse, event: Event): void {
    event.stopPropagation();
    this.postPendingDelete = post;
    this.deleteModalOpen = true;
  }

  closeDeletePostModal(): void {
    if (this.deletingPost) {
      return;
    }
    this.deleteModalOpen = false;
    this.postPendingDelete = null;
  }

  confirmDeletePost(): void {
    if (!this.postPendingDelete) {
      return;
    }
    const targetId = this.postPendingDelete.id;
    this.deletingPost = true;
    this.salePostService.deletePost(targetId).subscribe({
      next: () => {
        this.deletingPost = false;
        this.deleteModalOpen = false;
        this.postPendingDelete = null;
        if (this.selectedPost?.id === targetId) {
          this.selectedPost = null;
          this.selectedComment = null;
          this.comments = [];
          this.totalComments = 0;
        }
        this.toastr.success('Đã xóa bài đăng.');
        this.loadPosts(true);
      },
      error: (err) => {
        this.deletingPost = false;
        this.toastr.error(this.apiError.normalize(err, 'Không xóa được bài đăng').message);
      }
    });
  }

  togglePostFlag(post: SalePostResponse, field: 'auto_reply_enabled' | 'auto_create_order_enabled', event: Event): void {
    event.stopPropagation();
    if (!this.canWritePost) {
      return;
    }
    const payload: UpdateSalePostRequest =
      field === 'auto_reply_enabled'
        ? { auto_reply_enabled: !post.auto_reply_enabled }
        : { auto_create_order_enabled: !post.auto_create_order_enabled };

    this.salePostService.updatePost(post.id, payload).subscribe({
      next: (res) => {
        if (res.data) {
          this.posts = this.posts.map((p) => (p.id === res.data!.id ? res.data! : p));
          if (this.selectedPost?.id === res.data.id) {
            this.selectedPost = res.data;
          }
        }
        this.toastr.success('Đã cập nhật cấu hình tự động cho bài đăng.');
      },
      error: (err) => {
        this.toastr.error(this.apiError.normalize(err, 'Không cập nhật được cấu hình bài đăng').message);
      }
    });
  }

  approveReply(comment: PostCommentResponse): void {
    if (!this.selectedPost) {
      return;
    }
    const editedText = (this.replyDrafts[comment.id] ?? '').trim();
    if (!editedText) {
      this.toastr.warning('Vui lòng nhập nội dung trả lời trước khi duyệt.');
      return;
    }

    this.commentActionBusy[comment.id] = true;
    this.salePostService
      .approveReply(this.selectedPost.id, comment.id, { reply_text: editedText })
      .subscribe({
        next: (res) => {
          this.commentActionBusy[comment.id] = false;
          if (res.data) {
            this.updateCommentInState(res.data);
            this.replyDrafts[comment.id] = res.data.ai_reply_text ?? editedText;
            this.salePostService.notifyPostUpdated(this.selectedPost!.id);
            this.conversationService.notifyConversationUpdated('*');
            this.silentRefreshPosts();
            if (res.data.reply_status === 'FAILED') {
              this.toastr.warning(res.data.ai_confidence_note || 'Gửi phản hồi lên Facebook thất bại, có thể thử lại.');
            } else {
              this.toastr.success('Đã gửi phản hồi bình luận.');
            }
          }
        },
        error: (err) => {
          this.commentActionBusy[comment.id] = false;
          this.toastr.error(this.apiError.normalize(err, 'Không thể duyệt câu trả lời').message);
        }
      });
  }

  regenerateReply(comment: PostCommentResponse): void {
    if (!this.selectedPost) {
      return;
    }
    const chosenProvider = this.regenerateProvider[comment.id] ?? '';
    const useLlm = chosenProvider !== 'offline';
    const llmOption = chosenProvider ? { provider: chosenProvider } : undefined;

    this.commentActionBusy[comment.id] = true;
    this.salePostService
      .regenerateReply(this.selectedPost.id, comment.id, {
        use_llm: useLlm,
        llm: llmOption
      })
      .subscribe({
        next: (res) => {
          this.commentActionBusy[comment.id] = false;
          if (res.data) {
            this.updateCommentInState(res.data);
            this.replyDrafts[comment.id] = res.data.ai_reply_text ?? '';
            this.toastr.success('Đã cập nhật gợi ý trả lời.');
          }
        },
        error: (err) => {
          this.commentActionBusy[comment.id] = false;
          this.toastr.error(this.apiError.normalize(err, 'Không thể tạo lại gợi ý trả lời').message);
        }
      });
  }

  createDraftOrder(comment: PostCommentResponse): void {
    if (!this.selectedPost) {
      return;
    }
    const variantIssue = this.getCommentVariantIssue(comment);
    if (variantIssue.unavailable) {
      this.toastr.warning(variantIssue.reason || 'Phân loại màu/size khách đặt không có trong biến thể mở bán.');
      return;
    }
    this.creatingOrderForCommentId = comment.id;
    this.salePostService.createDraftOrderFromComment(this.selectedPost.id, comment.id).subscribe({
      next: (res) => {
        this.creatingOrderForCommentId = null;
        if (res.data) {
          this.updateCommentInState(res.data);
          this.silentRefreshPosts();
          this.toastr.success(`Đã tạo đơn hàng nháp ${res.data.draft_order_code || ''}.`);
        }
      },
      error: (err) => {
        this.creatingOrderForCommentId = null;
        this.toastr.error(this.apiError.normalize(err, 'Không tạo được đơn hàng nháp từ bình luận').message);
      }
    });
  }

  escalateToInbox(comment: PostCommentResponse): void {
    if (!this.selectedPost) {
      return;
    }
    this.escalatingCommentId = comment.id;
    this.salePostService.escalateCommentToInbox(this.selectedPost.id, comment.id).subscribe({
      next: (res) => {
        this.escalatingCommentId = null;
        const convId = res.data?.id;
        if (convId) {
          this.toastr.success('Đã chuyển bình luận sang Chốt đơn Pancake.');
          this.router.navigate(['/workbench'], { queryParams: { conversationId: convId } });
        } else {
          this.router.navigate(['/workbench']);
        }
      },
      error: (err) => {
        this.escalatingCommentId = null;
        this.toastr.error(this.apiError.normalize(err, 'Không chuyển được bình luận sang Pancake AI').message);
      }
    });
  }

  private updateCommentInState(updated: PostCommentResponse): void {
    this.comments = this.comments.map((c) => (c.id === updated.id ? updated : c));
    if (this.selectedComment?.id === updated.id) {
      this.selectedComment = updated;
    }
  }

  getPlatformLabel(platform: PostPlatform): string {
    return getPlatformLabelHelper(platform);
  }

  getPostStatusLabel(status: PostStatus): string {
    return getPostStatusLabelHelper(status);
  }

  getPostStatusBadgeClass(status: PostStatus): string {
    return getPostStatusBadgeClassHelper(status);
  }

  getIntentLabel(intent: CommentIntent): string {
    return getCommentIntentLabel(intent);
  }

  getIntentBadgeClass(intent: CommentIntent): string {
    return getCommentIntentBadgeClass(intent);
  }

  getReplyStatusLabel(status: CommentReplyStatus): string {
    return getReplyStatusLabelHelper(status);
  }

  getReplyStatusBadgeClass(status: CommentReplyStatus): string {
    return getReplyStatusBadgeClassHelper(status);
  }

  readExtractedString(comment: PostCommentResponse, key: string): string | null {
    const val = comment.extracted_fields?.[key];
    if (val === undefined || val === null || val === '') {
      return null;
    }
    return String(val);
  }

  readExtractedStringArray(comment: PostCommentResponse, key: string): string[] {
    const val = comment.extracted_fields?.[key];
    if (!Array.isArray(val)) {
      return [];
    }
    return val.map((item) => String(item)).filter((item) => Boolean(item && item.trim()));
  }

  getSelectedPostVariantLabels(): string[] {
    return formatActiveVariantLabels(this.selectedPostVariants, this.catalogColors, 12);
  }

  getCommentVariantIssue(comment: PostCommentResponse): {
    unavailable: boolean;
    reason: string | null;
    availableLabels: string[];
  } {
    if (comment.extracted_fields?.['variant_unavailable'] === true) {
      const reason = this.readExtractedString(comment, 'variant_unavailable_reason');
      const extractedAvailable = this.readExtractedStringArray(comment, 'available_variants');
      const fallbackAvailable =
        this.selectedPost?.product_sku && this.loadedVariantsSku === this.selectedPost.product_sku
          ? this.getSelectedPostVariantLabels()
          : [];
      return {
        unavailable: true,
        reason: reason || 'Phân loại màu/size khách đặt hiện không có trong biến thể đang mở bán.',
        availableLabels: extractedAvailable.length > 0 ? extractedAvailable : fallbackAvailable
      };
    }

    if (
      !comment.draft_order_code &&
      comment.intent === 'ORDER_INTENT' &&
      this.selectedPost?.product_sku &&
      this.loadedVariantsSku === this.selectedPost.product_sku
    ) {
      const liveCheck = checkSelectionAgainstVariants(
        this.readExtractedString(comment, 'color'),
        this.readExtractedString(comment, 'size'),
        this.selectedPostVariants,
        this.catalogColors
      );
      if (!liveCheck.available) {
        return {
          unavailable: true,
          reason: liveCheck.reason,
          availableLabels: this.getSelectedPostVariantLabels()
        };
      }
    }

    return { unavailable: false, reason: null, availableLabels: [] };
  }

  isInheritedFromPost(comment: PostCommentResponse): boolean {
    return comment.extracted_fields?.['inherited_from_post'] === true;
  }

  getExtractionCompletenessLabel(comment: PostCommentResponse): {
    label: string;
    isComplete: boolean;
    isError?: boolean;
  } {
    const variantIssue = this.getCommentVariantIssue(comment);
    if (variantIssue.unavailable) {
      return {
        label:
          variantIssue.reason ||
          'Khách chọn màu/size không có trong biến thể đang mở bán — không thể tạo đơn nháp.',
        isComplete: false,
        isError: true
      };
    }

    const hasProduct = Boolean(this.readExtractedString(comment, 'sku') || this.readExtractedString(comment, 'item'));
    const hasPhone = Boolean(this.readExtractedString(comment, 'phone'));
    const hasAddress = Boolean(this.readExtractedString(comment, 'shipping_address'));

    if (comment.intent === 'RETURN_INTENT') {
      return {
        label: comment.draft_order_code
          ? `Khách yêu cầu trả hàng cho đơn #${comment.draft_order_code} — kiểm tra ở Đơn hàng hoặc Mở chat Pancake.`
          : 'Khách yêu cầu trả hàng — hãy gửi trả lời xin mã đơn/SĐT hoặc Mở chat Pancake.',
        isComplete: Boolean(comment.draft_order_code),
        isError: true
      };
    }
    if (comment.intent === 'CANCEL_INTENT') {
      return {
        label: comment.draft_order_code
          ? `Khách muốn hủy đơn #${comment.draft_order_code} — kiểm tra ở Đơn hàng hoặc Mở chat Pancake.`
          : 'Khách có ý định hủy đơn — hãy Mở chat Pancake hoặc xác nhận lại với khách.',
        isComplete: false,
        isError: true
      };
    }
    if (comment.intent === 'EXCHANGE_INTENT') {
      return {
        label: comment.draft_order_code
          ? `Khách muốn đổi mẫu (liên quan #${comment.draft_order_code}) — kiểm tra đơn hoặc Mở chat Pancake tư vấn thêm.`
          : 'Khách muốn đổi sang mẫu khác — hãy gửi gợi ý mẫu còn hàng hoặc Mở chat Pancake.',
        isComplete: Boolean(comment.draft_order_code)
      };
    }
    if (hasProduct && hasPhone && hasAddress) {
      return { label: 'Đã đủ thông tin giao hàng — sẵn sàng chốt Đơn nháp.', isComplete: true };
    }
    if (hasProduct && comment.intent === 'ORDER_INTENT') {
      return { label: 'Đã nhận diện áo — thiếu SĐT/địa chỉ. Hãy Tạo đơn nháp & Chuyển Inbox để hỏi thêm khách.', isComplete: false };
    }
    if (comment.intent === 'PRODUCT_INQUIRY') {
      return { label: 'Nên trả lời công khai giá/size bên dưới hoặc Chuyển Inbox nếu cần tư vấn sâu.', isComplete: true };
    }
    return { label: 'Kiểm tra nội dung bình luận và chọn trả lời công khai hoặc Chuyển Inbox.', isComplete: false };
  }
}
