import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { AppendConversationMessageRequest } from '../../dto/request/Conversation/ConversationRequest';
import { ApiResponse } from '../../dto/response/ApiResponse';
import {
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

  constructor(private http: HttpClient) {}

  getConversations(
    status?: ConversationStatus | '',
    page = 0,
    size = 20
  ): Observable<ApiResponse<PageResponse<ConversationSessionResponse>>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) params = params.set('status', status);
    return this.http.get<ApiResponse<PageResponse<ConversationSessionResponse>>>(this.apiUrl, { params });
  }

  getConversationById(id: string): Observable<ApiResponse<ConversationSessionResponse>> {
    return this.http.get<ApiResponse<ConversationSessionResponse>>(`${this.apiUrl}/${encodeURIComponent(id)}`);
  }

  appendMessage(
    id: string,
    request: AppendConversationMessageRequest
  ): Observable<ApiResponse<ConversationMessageResponse>> {
    return this.http.post<ApiResponse<ConversationMessageResponse>>(
      `${this.apiUrl}/${encodeURIComponent(id)}/messages`,
      request
    );
  }
}
