import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { ApiResponse } from '../../dto/response/ApiResponse';
import {
  AssistConversationRequest,
  LlmNormalizeRequest,
  SuggestQuestionRequest
} from '../../dto/request/Llm/LlmRequest';
import {
  ConversationAiAssistResponse,
  LlmPreprocessResponse,
  SuggestQuestionResponse
} from '../../dto/response/Extraction/ExtractionResponse';
import { LlmStatusResponse } from '../../dto/response/Health/HealthResponse';

@Injectable({
  providedIn: 'root'
})
export class LlmService {
  private readonly apiUrl = `${BaseURL.API_URL}llm`;

  constructor(private http: HttpClient) {}

  getStatus(): Observable<ApiResponse<LlmStatusResponse>> {
    return this.http.get<ApiResponse<LlmStatusResponse>>(`${this.apiUrl}/status`);
  }

  normalize(request: LlmNormalizeRequest): Observable<ApiResponse<LlmPreprocessResponse>> {
    return this.http.post<ApiResponse<LlmPreprocessResponse>>(`${this.apiUrl}/normalize`, request);
  }

  suggestQuestion(request: SuggestQuestionRequest): Observable<ApiResponse<SuggestQuestionResponse>> {
    return this.http.post<ApiResponse<SuggestQuestionResponse>>(`${this.apiUrl}/suggest-question`, request);
  }

  assistConversation(request: AssistConversationRequest): Observable<ApiResponse<ConversationAiAssistResponse>> {
    return this.http.post<ApiResponse<ConversationAiAssistResponse>>(`${this.apiUrl}/assist-conversation`, request);
  }
}
