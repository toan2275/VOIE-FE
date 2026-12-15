import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import {
  ApproveCommentReplyRequest,
  CreatePostCommentRequest,
  CreateSalePostRequest,
  OpenShopInboxRequest,
  RegenerateCommentReplyRequest,
  SendShopInboxMessageRequest,
  UpdateSalePostRequest
} from '../../dto/request/Post/SalePostRequest';
import { ApiResponse } from '../../dto/response/ApiResponse';
import { ChannelSyncResponse } from '../../dto/response/Channel/ChannelConfigResponse';
import { PageResponse } from '../../dto/response/PageResponse';
import {
  ChannelStatusSummaryResponse,
  PostCommentResponse,
  PublicPostCommentResponse,
  SalePostResponse,
  ShopInboxSessionResponse
} from '../../dto/response/Post/SalePostResponse';
import { ConversationSessionResponse } from '../../dto/response/Conversation/ConversationInboxResponse';
import { CommentIntent } from '../../helper/enums/CommentIntent';
import { CommentReplyStatus } from '../../helper/enums/CommentReplyStatus';
import { PostPlatform } from '../../helper/enums/PostPlatform';
import { PostStatus } from '../../helper/enums/PostStatus';

@Injectable({
  providedIn: 'root'
})
export class SalePostService {
  private readonly apiUrl = `${BaseURL.API_URL}posts`;
  private readonly syncSubject = new Subject<string>();
  private broadcastChannel: BroadcastChannel | null =
    typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('voie_sale_posts_sync') : null;

  readonly syncEvents$ = this.syncSubject.asObservable();

  constructor(private http: HttpClient) {
    if (this.broadcastChannel) {
      this.broadcastChannel.onmessage = (event: MessageEvent<string>) => {
        if (typeof event.data === 'string' && event.data) {
          this.syncSubject.next(event.data);
        }
      };
    }
  }

  notifyPostUpdated(postId: string): void {
    this.syncSubject.next(postId);
    this.broadcastChannel?.postMessage(postId);
  }

  getPosts(
    status?: PostStatus | '',
    platform?: PostPlatform | '',
    page = 0,
    size = 20,
    queue?: 'ALL' | 'PENDING' | 'HAS_ORDERS' | 'PROCESSED' | ''
  ): Observable<ApiResponse<PageResponse<SalePostResponse>>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) params = params.set('status', status);
    if (platform) params = params.set('platform', platform);
    if (queue && queue !== 'ALL') params = params.set('queue', queue);
    return this.http.get<ApiResponse<PageResponse<SalePostResponse>>>(this.apiUrl, { params });
  }

  getChannelStatusSummary(): Observable<ApiResponse<ChannelStatusSummaryResponse>> {
    return this.http.get<ApiResponse<ChannelStatusSummaryResponse>>(`${this.apiUrl}/channel-status`);
  }

  getPostById(id: string): Observable<ApiResponse<SalePostResponse>> {
    return this.http.get<ApiResponse<SalePostResponse>>(`${this.apiUrl}/${encodeURIComponent(id)}`);
  }

  createPost(request: CreateSalePostRequest): Observable<ApiResponse<SalePostResponse>> {
    return this.http.post<ApiResponse<SalePostResponse>>(this.apiUrl, request);
  }

  updatePost(id: string, request: UpdateSalePostRequest): Observable<ApiResponse<SalePostResponse>> {
    return this.http.patch<ApiResponse<SalePostResponse>>(`${this.apiUrl}/${encodeURIComponent(id)}`, request);
  }

  deletePost(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/${encodeURIComponent(id)}`);
  }

  syncFromFacebook(): Observable<ApiResponse<ChannelSyncResponse>> {
    return this.http.post<ApiResponse<ChannelSyncResponse>>(`${this.apiUrl}/sync-facebook`, {});
  }

  getComments(
    postId: string,
    replyStatus?: CommentReplyStatus | '',
    intent?: CommentIntent | '',
    page = 0,
    size = 20
  ): Observable<ApiResponse<PageResponse<PostCommentResponse>>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (replyStatus) params = params.set('reply_status', replyStatus);
    if (intent) params = params.set('intent', intent);
    return this.http.get<ApiResponse<PageResponse<PostCommentResponse>>>(
      `${this.apiUrl}/${encodeURIComponent(postId)}/comments`,
      { params }
    );
  }

  getPublicComments(
    postId: string,
    page = 0,
    size = 20
  ): Observable<ApiResponse<PageResponse<PublicPostCommentResponse>>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<ApiResponse<PageResponse<PublicPostCommentResponse>>>(
      `${this.apiUrl}/${encodeURIComponent(postId)}/public-comments`,
      { params }
    );
  }

  createComment(postId: string, request: CreatePostCommentRequest): Observable<ApiResponse<PostCommentResponse>> {
    return this.http.post<ApiResponse<PostCommentResponse>>(
      `${this.apiUrl}/${encodeURIComponent(postId)}/comments`,
      request
    );
  }

  approveReply(
    postId: string,
    commentId: string,
    request?: ApproveCommentReplyRequest
  ): Observable<ApiResponse<PostCommentResponse>> {
    return this.http.post<ApiResponse<PostCommentResponse>>(
      `${this.apiUrl}/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}/approve-reply`,
      request ?? {}
    );
  }

  regenerateReply(
    postId: string,
    commentId: string,
    request?: RegenerateCommentReplyRequest
  ): Observable<ApiResponse<PostCommentResponse>> {
    return this.http.post<ApiResponse<PostCommentResponse>>(
      `${this.apiUrl}/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}/regenerate-reply`,
      request ?? {}
    );
  }

  createDraftOrderFromComment(
    postId: string,
    commentId: string
  ): Observable<ApiResponse<PostCommentResponse>> {
    return this.http.post<ApiResponse<PostCommentResponse>>(
      `${this.apiUrl}/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}/draft-order`,
      {}
    );
  }

  escalateCommentToInbox(
    postId: string,
    commentId: string
  ): Observable<ApiResponse<ConversationSessionResponse>> {
    return this.http.post<ApiResponse<ConversationSessionResponse>>(
      `${this.apiUrl}/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}/escalate-inbox`,
      {}
    );
  }

  openCommentShopInbox(postId: string, commentId: string): Observable<ApiResponse<ShopInboxSessionResponse>> {
    return this.http.post<ApiResponse<ShopInboxSessionResponse>>(
      `${this.apiUrl}/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}/shop-inbox`,
      {}
    );
  }

  getCommentShopInbox(postId: string, commentId: string): Observable<ApiResponse<ShopInboxSessionResponse>> {
    return this.http.get<ApiResponse<ShopInboxSessionResponse>>(
      `${this.apiUrl}/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}/shop-inbox`
    );
  }

  sendCommentShopInboxMessage(
    postId: string,
    commentId: string,
    request: SendShopInboxMessageRequest
  ): Observable<ApiResponse<ShopInboxSessionResponse>> {
    return this.http.post<ApiResponse<ShopInboxSessionResponse>>(
      `${this.apiUrl}/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}/shop-inbox/messages`,
      request
    );
  }

  openDirectShopInbox(
    postId: string,
    request: OpenShopInboxRequest = {}
  ): Observable<ApiResponse<ShopInboxSessionResponse>> {
    return this.http.post<ApiResponse<ShopInboxSessionResponse>>(
      `${this.apiUrl}/${encodeURIComponent(postId)}/shop-inbox`,
      request
    );
  }

  getDirectShopInbox(postId: string, threadToken: string): Observable<ApiResponse<ShopInboxSessionResponse>> {
    const params = new HttpParams().set('thread_token', threadToken);
    return this.http.get<ApiResponse<ShopInboxSessionResponse>>(
      `${this.apiUrl}/${encodeURIComponent(postId)}/shop-inbox`,
      { params }
    );
  }

  sendDirectShopInboxMessage(
    postId: string,
    request: SendShopInboxMessageRequest
  ): Observable<ApiResponse<ShopInboxSessionResponse>> {
    return this.http.post<ApiResponse<ShopInboxSessionResponse>>(
      `${this.apiUrl}/${encodeURIComponent(postId)}/shop-inbox/messages`,
      request
    );
  }
}
