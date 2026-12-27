import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { ApiResponse } from '../../dto/response/ApiResponse';
import {
  BenchmarkEvaluateRequest,
  BenchmarkLiveEvalResponse,
  BenchmarksResponse,
  ConversationsDocResponse,
  QuickSamplesResponse
} from '../../dto/response/Reference/ReferenceDataResponse';

@Injectable({
  providedIn: 'root'
})
export class ReferenceDataService {
  private readonly apiUrl = BaseURL.API_URL;

  constructor(private http: HttpClient) {}

  getSamples(): Observable<ApiResponse<QuickSamplesResponse>> {
    return this.http.get<ApiResponse<QuickSamplesResponse>>(`${this.apiUrl}samples`);
  }

  getConversations(): Observable<ApiResponse<ConversationsDocResponse>> {
    return this.http.get<ApiResponse<ConversationsDocResponse>>(`${this.apiUrl}conversations`);
  }

  getBenchmarks(): Observable<ApiResponse<BenchmarksResponse>> {
    return this.http.get<ApiResponse<BenchmarksResponse>>(`${this.apiUrl}benchmarks`);
  }

  evaluateLiveM3(
    request: BenchmarkEvaluateRequest = {}
  ): Observable<ApiResponse<BenchmarkLiveEvalResponse>> {
    return this.http.post<ApiResponse<BenchmarkLiveEvalResponse>>(
      `${this.apiUrl}benchmarks/evaluate`,
      request
    );
  }
}
