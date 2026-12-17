import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject, interval, takeUntil } from 'rxjs';
import { CreatePostCommentRequest } from '../../dto/request/Post/SalePostRequest';
import { ColorResponse } from '../../dto/response/Catalog/CatalogResponse';
import { ProductVariantResponse } from '../../dto/response/Catalog/VariantResponse';
import {
  PublicPostCommentResponse,
  SalePostResponse,
  ShopInboxSessionResponse
} from '../../dto/response/Post/SalePostResponse';
import {
  UiErrorState,
  emptyUiError,
  formatVnd,
  resolveColorDisplayName,
  resolvePostImages,
  toUiError
} from '../../helper/catalog-utils';
import { AuthService } from '../../service/AuthService/auth-service.service';
import { CatalogService } from '../../service/CatalogService/catalog.service';
import { CatalogVariantService } from '../../service/CatalogVariantService/catalog-variant.service';
import { ConversationInboxService } from '../../service/ConversationService/conversation-inbox.service';
import { SalePostService } from '../../service/SalePostService/sale-post.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';

@Component({
  selector: 'app-shop',
  templateUrl: './shop.component.html',
  styleUrls: ['./shop.component.css']
})
export class ShopComponent implements OnInit, OnDestroy {
  readonly formatCurrency = formatVnd;
  readonly getPostImages = resolvePostImages;

  isStaffSignedIn = false;

  loadingPosts = false;
  postsError: UiErrorState = emptyUiError();
  posts: SalePostResponse[] = [];
  totalPosts = 0;
  postsPage = 0;
  readonly postsPageSize = 12;

  selectedPost: SalePostResponse | null = null;
  catalogColors: ColorResponse[] = [];
  selectedPostVariants: ProductVariantResponse[] = [];
  loadingVariants = false;
  variantsLoadedForSku: string | null = null;

  loadingComments = false;
  commentsError: UiErrorState = emptyUiError();
  comments: PublicPostCommentResponse[] = [];
  totalComments = 0;
  commentsPage = 0;
  readonly commentsPageSize = 20;

  replyToComment: PublicPostCommentResponse | null = null;
  submittingComment = false;
  lastSubmittedSuccess = '';
  lastSubmittedWarning = '';
  commentForm: FormGroup;

  // Customer-to-Shop Private Inbox Drawer
  @ViewChild('inboxScrollBox') inboxScrollBox?: ElementRef<HTMLElement>;
  inboxDrawerOpen = false;
  loadingInbox = false;
  sendingInboxMessage = false;
  inboxError: UiErrorState = emptyUiError();
  inboxSession: ShopInboxSessionResponse | null = null;
  activeInboxCommentId: string | null = null;
  inboxCustomerName = '';
  inboxDraftMessage = '';

  private readonly destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private salePostService: SalePostService,
    private catalogService: CatalogService,
    private catalogVariantService: CatalogVariantService,
    private conversationService: ConversationInboxService,
    private apiError: ApiErrorService,
    private toastr: ToastrService
  ) {
    this.commentForm = this.fb.group({
      author_name: ['', [Validators.required, Validators.maxLength(100)]],
      comment_text: ['', [Validators.required, Validators.maxLength(4000)]]
    });
  }

  ngOnInit(): void {
    this.isStaffSignedIn = this.authService.isAuthenticated();
    this.authService.authState$
      .pipe(takeUntil(this.destroy$))
      .subscribe((state) => {
        this.isStaffSignedIn = state.isAuthenticated;
      });
    this.loadCatalogColors();
    this.loadPosts(true);

    this.salePostService.syncEvents$
      .pipe(takeUntil(this.destroy$))
      .subscribe((updatedPostId) => {
        if (this.selectedPost?.id === updatedPostId) {
          this.silentRefreshComments();
        }
        if (this.inboxDrawerOpen && this.inboxSession?.sale_post_id === updatedPostId) {
          this.refreshActiveInbox(true);
        }
      });

    this.conversationService.syncEvents$
      .pipe(takeUntil(this.destroy$))
      .subscribe((updatedConvId) => {
        if (
          this.inboxDrawerOpen &&
          this.inboxSession &&
          (updatedConvId === '*' || updatedConvId === this.inboxSession.conversation_id)
        ) {
          this.refreshActiveInbox(true);
        }
      });

    interval(5000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
          return;
        }
        if (this.selectedPost && !this.submittingComment) {
          this.silentRefreshComments();
        }
        if (this.inboxDrawerOpen && this.inboxSession && !this.sendingInboxMessage && !this.loadingInbox) {
          this.refreshActiveInbox(true);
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

  loadPosts(autoSelectFirst = false): void {
    this.loadingPosts = true;
    this.postsError = emptyUiError();

    this.salePostService.getPosts('PUBLISHED', '', this.postsPage, this.postsPageSize).subscribe({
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
            this.comments = [];
            this.totalComments = 0;
          }
        } else if (autoSelectFirst && this.posts.length > 0) {
          this.selectPost(this.posts[0]);
        }
      },
      error: (err) => {
        this.loadingPosts = false;
        this.postsError = toUiError(this.apiError.normalize(err, 'Không tải được danh sách bài đăng cửa hàng'));
      }
    });
  }

  selectPost(post: SalePostResponse): void {
    this.selectedPost = post;
    this.replyToComment = null;
    this.lastSubmittedSuccess = '';
    this.lastSubmittedWarning = '';
    this.commentsPage = 0;
    this.loadSelectedPostVariants(post.product_sku);
    this.loadComments();
  }

  get activeSelectedVariants(): ProductVariantResponse[] {
    return this.selectedPostVariants.filter((v) => v.active);
  }

  getVariantDisplayColor(colorCode: string): string {
    return resolveColorDisplayName(colorCode, this.catalogColors);
  }

  pickVariantIntoComment(variant: ProductVariantResponse): void {
    if (!variant.active || (variant.stock_quantity ?? 0) <= 0) {
      return;
    }
    const snippet = `màu ${this.getVariantDisplayColor(variant.color_code)} size ${variant.size_code}`;
    const current = (this.commentForm.get('comment_text')?.value || '').trim();
    const next = current ? `${current} ${snippet}` : `Lấy 1 cái ${snippet}`;
    this.commentForm.patchValue({ comment_text: next });
  }

  private loadCatalogColors(): void {
    this.catalogService.getOverview().subscribe({
      next: (res) => {
        this.catalogColors = res.data?.colors ?? [];
      },
      error: () => void 0
    });
  }

  private loadSelectedPostVariants(sku: string | null | undefined): void {
    const cleanSku = (sku || '').trim();
    if (!cleanSku) {
      this.selectedPostVariants = [];
      this.variantsLoadedForSku = null;
      this.loadingVariants = false;
      return;
    }
    this.loadingVariants = true;
    this.catalogVariantService.getVariantsBySku(cleanSku).subscribe({
      next: (res) => {
        if (this.selectedPost?.product_sku !== cleanSku) {
          return;
        }
        this.loadingVariants = false;
        this.selectedPostVariants = res.data ?? [];
        this.variantsLoadedForSku = cleanSku;
      },
      error: () => {
        if (this.selectedPost?.product_sku !== cleanSku) {
          return;
        }
        this.loadingVariants = false;
        this.selectedPostVariants = [];
        this.variantsLoadedForSku = cleanSku;
      }
    });
  }

  loadComments(): void {
    if (!this.selectedPost) {
      return;
    }
    this.loadingComments = true;
    this.commentsError = emptyUiError();

    this.salePostService
      .getPublicComments(this.selectedPost.id, this.commentsPage, this.commentsPageSize)
      .subscribe({
        next: (res) => {
          this.loadingComments = false;
          this.comments = res.data?.content ?? [];
          this.totalComments = res.data?.total_elements ?? this.comments.length;
        },
        error: (err) => {
          this.loadingComments = false;
          this.commentsError = toUiError(this.apiError.normalize(err, 'Không tải được bình luận bài viết'));
        }
      });
  }

  goToPostsPage(nextPage: number): void {
    if (nextPage < 0 || nextPage >= this.totalPostsPages || nextPage === this.postsPage) {
      return;
    }
    this.postsPage = nextPage;
    this.loadCatalogColors();
    this.loadPosts(true);
  }

  goToCommentsPage(nextPage: number): void {
    if (nextPage < 0 || nextPage >= this.totalCommentsPages || nextPage === this.commentsPage) {
      return;
    }
    this.commentsPage = nextPage;
    this.loadComments();
  }

  private silentRefreshComments(): void {
    if (!this.selectedPost || this.loadingComments) {
      return;
    }
    const postId = this.selectedPost.id;
    this.salePostService
      .getPublicComments(postId, this.commentsPage, this.commentsPageSize)
      .subscribe({
        next: (res) => {
          if (this.selectedPost?.id !== postId) {
            return;
          }
          this.comments = res.data?.content ?? [];
          this.totalComments = res.data?.total_elements ?? this.comments.length;
        },
        error: () => void 0
      });
  }

  startFollowUpComment(comment: PublicPostCommentResponse): void {
    this.replyToComment = comment;
    if (!this.commentForm.get('author_name')?.value) {
      this.commentForm.patchValue({ author_name: comment.author_name });
    }
  }

  clearFollowUpComment(): void {
    this.replyToComment = null;
  }

  submitComment(): void {
    if (!this.selectedPost) {
      return;
    }
    if (this.commentForm.invalid) {
      this.commentForm.markAllAsTouched();
      return;
    }

    const raw = this.commentForm.getRawValue();
    const request: CreatePostCommentRequest = {
      author_name: raw.author_name.trim(),
      comment_text: raw.comment_text.trim(),
      parent_comment_id: this.replyToComment?.id ?? null,
      use_llm: true
    };

    this.submittingComment = true;
    this.lastSubmittedSuccess = '';
    this.lastSubmittedWarning = '';

    this.salePostService.createComment(this.selectedPost.id, request).subscribe({
      next: (res) => {
        this.submittingComment = false;
        this.commentForm.patchValue({ comment_text: '' });
        this.replyToComment = null;
        const fields = res.data?.extracted_fields;
        if (fields?.['variant_unavailable'] === true) {
          const reason =
            typeof fields['variant_unavailable_reason'] === 'string' && fields['variant_unavailable_reason'].trim()
              ? fields['variant_unavailable_reason'].trim()
              : 'Màu hoặc size bạn chọn hiện không có trong danh sách biến thể đang mở bán.';
          const available = Array.isArray(fields['available_variants'])
            ? (fields['available_variants'] as unknown[]).map(String).filter(Boolean)
            : [];
          const availableText = available.length > 0 ? ` Phân loại mở bán: ${available.join(', ')}.` : '';
          this.lastSubmittedWarning = `${reason}${availableText}`;
          this.toastr.warning('Màu/size vừa chọn hiện không mở bán.');
        } else {
          this.lastSubmittedSuccess =
            'Bình luận của bạn đã được gửi thành công! Nhân viên VOIE sẽ phản hồi ngay bên dưới.';
          this.toastr.success('Đã gửi bình luận tới VOIE Shop.');
        }
        this.salePostService.notifyPostUpdated(this.selectedPost!.id);
        this.loadComments();
        this.loadPosts(false);
      },
      error: (err) => {
        this.submittingComment = false;
        this.toastr.error(this.apiError.normalize(err, 'Không gửi được bình luận').message);
      }
    });
  }

  openCommentInbox(comment: PublicPostCommentResponse): void {
    if (!this.selectedPost) {
      return;
    }
    this.inboxDrawerOpen = true;
    this.loadingInbox = true;
    this.inboxError = emptyUiError();
    this.activeInboxCommentId = comment.id;
    this.inboxCustomerName = comment.author_name || this.commentForm.get('author_name')?.value || '';
    this.inboxDraftMessage = '';

    this.salePostService.openCommentShopInbox(this.selectedPost.id, comment.id).subscribe({
      next: (res) => {
        this.loadingInbox = false;
        this.inboxSession = res.data ?? null;
        if (res.data?.customer_name) {
          this.inboxCustomerName = res.data.customer_name;
        }
        this.scrollInboxToBottom();
      },
      error: (err) => {
        this.loadingInbox = false;
        this.inboxError = toUiError(this.apiError.normalize(err, 'Không mở được hộp thư Inbox với shop'));
      }
    });
  }

  openDirectPostInbox(): void {
    if (!this.selectedPost) {
      return;
    }
    this.inboxDrawerOpen = true;
    this.loadingInbox = true;
    this.inboxError = emptyUiError();
    this.activeInboxCommentId = null;
    this.inboxDraftMessage = '';

    const savedToken = this.readSavedThreadToken(this.selectedPost.id);
    const preferredName = (this.commentForm.get('author_name')?.value || this.inboxCustomerName || '').trim();

    this.salePostService
      .openDirectShopInbox(this.selectedPost.id, {
        customer_name: preferredName || undefined,
        thread_token: savedToken || undefined
      })
      .subscribe({
        next: (res) => {
          this.loadingInbox = false;
          this.inboxSession = res.data ?? null;
          if (res.data?.thread_token) {
            this.saveThreadToken(this.selectedPost!.id, res.data.thread_token);
          }
          if (res.data?.customer_name && res.data.customer_name !== 'Khách VOIE Shop') {
            this.inboxCustomerName = res.data.customer_name;
          }
          this.scrollInboxToBottom();
        },
        error: (err) => {
          this.loadingInbox = false;
          this.inboxError = toUiError(this.apiError.normalize(err, 'Không mở được hộp thư Inbox với shop'));
        }
      });
  }

  closeInboxDrawer(): void {
    this.inboxDrawerOpen = false;
  }

  refreshActiveInbox(silent = false): void {
    if (!this.inboxSession) {
      return;
    }
    const postId = this.inboxSession.sale_post_id;
    const commentId = this.activeInboxCommentId || this.inboxSession.comment_id;
    const threadToken = this.inboxSession.thread_token;

    if (!silent) {
      this.loadingInbox = true;
      this.inboxError = emptyUiError();
    }

    const obs$ = commentId
      ? this.salePostService.getCommentShopInbox(postId, commentId)
      : threadToken
        ? this.salePostService.getDirectShopInbox(postId, threadToken)
        : null;

    if (!obs$) {
      this.loadingInbox = false;
      return;
    }

    obs$.subscribe({
      next: (res) => {
        this.loadingInbox = false;
        if (!res.data) {
          return;
        }
        const prevCount = this.inboxSession?.messages?.length ?? 0;
        const nextCount = res.data.messages?.length ?? 0;
        this.inboxSession = res.data;
        if (nextCount > prevCount) {
          this.scrollInboxToBottom();
        }
      },
      error: (err) => {
        this.loadingInbox = false;
        if (!silent) {
          this.inboxError = toUiError(this.apiError.normalize(err, 'Không cập nhật được hộp thư Inbox'));
        }
      }
    });
  }

  onInboxComposerKeydown(event: Event): void {
    const keyEvent = event as KeyboardEvent;
    if (keyEvent.key === 'Enter' && !keyEvent.shiftKey) {
      event.preventDefault();
      this.sendInboxMessage();
    }
  }

  sendInboxMessage(): void {
    if (!this.inboxSession || this.sendingInboxMessage) {
      return;
    }
    const text = this.inboxDraftMessage.trim();
    if (!text) {
      return;
    }
    const postId = this.inboxSession.sale_post_id;
    const commentId = this.activeInboxCommentId || this.inboxSession.comment_id;
    const authorName = this.inboxCustomerName.trim() || undefined;

    this.sendingInboxMessage = true;
    this.inboxError = emptyUiError();

    const obs$ = commentId
      ? this.salePostService.sendCommentShopInboxMessage(postId, commentId, {
          author_name: authorName,
          message_text: text
        })
      : this.salePostService.sendDirectShopInboxMessage(postId, {
          author_name: authorName,
          thread_token: this.inboxSession.thread_token || undefined,
          message_text: text
        });

    obs$.subscribe({
      next: (res) => {
        this.sendingInboxMessage = false;
        this.inboxDraftMessage = '';
        if (res.data) {
          this.inboxSession = res.data;
          if (res.data.thread_token) {
            this.saveThreadToken(postId, res.data.thread_token);
          }
          this.conversationService.notifyConversationUpdated(res.data.conversation_id);
          this.scrollInboxToBottom();
        }
      },
      error: (err) => {
        this.sendingInboxMessage = false;
        this.toastr.error(this.apiError.normalize(err, 'Không gửi được tin nhắn Inbox').message);
      }
    });
  }

  private scrollInboxToBottom(): void {
    setTimeout(() => {
      const el = this.inboxScrollBox?.nativeElement;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    }, 40);
  }

  private readSavedThreadToken(postId: string): string | null {
    try {
      return localStorage.getItem(`voie_shop_inbox_token:${postId}`);
    } catch {
      return null;
    }
  }

  private saveThreadToken(postId: string, token: string): void {
    try {
      localStorage.setItem(`voie_shop_inbox_token:${postId}`, token);
    } catch {
      // Ignore storage quota / private mode restrictions
    }
  }
}
