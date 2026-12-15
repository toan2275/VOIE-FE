import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import {
  AppendConversationMessageRequest,
  ConversationAiAssistRequest,
  CreateConversationRequest,
  UpdateConversationStatusRequest
} from '../../dto/request/Conversation/ConversationRequest';
import { ApiResponse } from '../../dto/response/ApiResponse';
import {
  ConversationAiWorkspaceResponse,
  ConversationMessageResponse,
  ConversationSessionResponse
} from '../../dto/response/Conversation/ConversationInboxResponse';
import { PageResponse } from '../../dto/response/PageResponse';
import { ConversationStatus } from '../../helper/enums/ConversationStatus';

@Injectable({
  providedIn: 'root'
})
export class ConversationInboxService {
  private readonly apiUrl = `${BaseURL.API_URL}conversations-inbox`;
  private readonly syncSubject = new Subject<string>();
  private broadcastChannel: BroadcastChannel | null =
    typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('voie_conversations_sync') : null;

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

  notifyConversationUpdated(conversationId = '*'): void {
    this.syncSubject.next(conversationId);
    this.broadcastChannel?.postMessage(conversationId);
  }

  getConversations(
    status?: ConversationStatus | '',
    page = 0,
    size = 20,
    keyword?: string,
    activeOnly?: boolean
  ): Observable<ApiResponse<PageResponse<ConversationSessionResponse>>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) {
      params = params.set('status', status);
    }
    if (activeOnly) {
      params = params.set('activeOnly', 'true');
    }
    if (keyword && keyword.trim()) {
      params = params.set('keyword', keyword.trim());
    }
    return this.http.get<ApiResponse<PageResponse<ConversationSessionResponse>>>(this.apiUrl, { params });
  }

  createConversation(
    request: CreateConversationRequest
  ): Observable<ApiResponse<ConversationSessionResponse>> {
    return this.http.post<ApiResponse<ConversationSessionResponse>>(this.apiUrl, request);
  }

  getConversationById(id: string): Observable<ApiResponse<ConversationSessionResponse>> {
    return this.http.get<ApiResponse<ConversationSessionResponse>>(
      `${this.apiUrl}/${encodeURIComponent(id)}`
    );
  }

  markAsRead(id: string): Observable<ApiResponse<ConversationSessionResponse>> {
    return this.http.patch<ApiResponse<ConversationSessionResponse>>(
      `${this.apiUrl}/${encodeURIComponent(id)}/read`,
      {}
    );
  }

  updateStatus(
    id: string,
    request: UpdateConversationStatusRequest
  ): Observable<ApiResponse<ConversationSessionResponse>> {
    return this.http.patch<ApiResponse<ConversationSessionResponse>>(
      `${this.apiUrl}/${encodeURIComponent(id)}/status`,
      request
    );
  }

  appendMessage(
    conversationId: string,
    request: AppendConversationMessageRequest
  ): Observable<ApiResponse<ConversationMessageResponse>> {
    return this.http.post<ApiResponse<ConversationMessageResponse>>(
      `${this.apiUrl}/${encodeURIComponent(conversationId)}/messages`,
      request
    );
  }

  runAiAssist(
    conversationId: string,
    request: ConversationAiAssistRequest = {}
  ): Observable<ApiResponse<ConversationAiWorkspaceResponse>> {
    return this.http.post<ApiResponse<ConversationAiWorkspaceResponse>>(
      `${this.apiUrl}/${encodeURIComponent(conversationId)}/ai-assist`,
      request
    );
  }
}
