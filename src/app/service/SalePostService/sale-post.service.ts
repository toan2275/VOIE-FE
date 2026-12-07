import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import {
  ApproveCommentReplyRequest,
  CreatePostCommentRequest,
  CreateSalePostRequest,
  RegenerateCommentReplyRequest,
  UpdateSalePostRequest
} from '../../dto/request/Post/SalePostRequest';
import { ApiResponse } from '../../dto/response/ApiResponse';
import { PageResponse } from '../../dto/response/PageResponse';
import { PostCommentResponse, SalePostResponse } from '../../dto/response/Post/SalePostResponse';
import { CommentIntent } from '../../helper/enums/CommentIntent';
import { CommentReplyStatus } from '../../helper/enums/CommentReplyStatus';
import { PostPlatform } from '../../helper/enums/PostPlatform';
import { PostStatus } from '../../helper/enums/PostStatus';

@Injectable({
  providedIn: 'root'
})
export class SalePostService {
  private readonly apiUrl = `${BaseURL.API_URL}posts`;

  constructor(private http: HttpClient) {}

  getPosts(
    status?: PostStatus | '',
    platform?: PostPlatform | '',
    page = 0,
    size = 20
  ): Observable<ApiResponse<PageResponse<SalePostResponse>>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) params = params.set('status', status);
    if (platform) params = params.set('platform', platform);
    return this.http.get<ApiResponse<PageResponse<SalePostResponse>>>(this.apiUrl, { params });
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
}
