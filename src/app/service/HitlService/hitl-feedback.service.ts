import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import {
  CreateHitlFeedbackRequest,
  ExportHitlDatasetRequest
} from '../../dto/request/Hitl/HitlFeedbackRequest';
import { ApiResponse } from '../../dto/response/ApiResponse';
import {
  HitlFeedbackExportResponse,
  HitlFeedbackResponse,
  HitlFeedbackSummaryResponse
} from '../../dto/response/Hitl/HitlFeedbackResponse';
import { PageResponse } from '../../dto/response/PageResponse';

@Injectable({
  providedIn: 'root'
})
export class HitlFeedbackService {
  private readonly apiUrl = `${BaseURL.API_URL}hitl-feedback`;

  constructor(private http: HttpClient) {}

  getFeedbacks(
    exportedOnly?: boolean,
    page = 0,
    size = 20,
    keyword?: string
  ): Observable<ApiResponse<PageResponse<HitlFeedbackResponse>>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (exportedOnly !== undefined) {
      params = params.set('exportedOnly', String(exportedOnly));
    }
    if (keyword && keyword.trim()) {
      params = params.set('keyword', keyword.trim());
    }
    return this.http.get<ApiResponse<PageResponse<HitlFeedbackResponse>>>(this.apiUrl, { params });
  }

  getSummary(): Observable<ApiResponse<HitlFeedbackSummaryResponse>> {
    return this.http.get<ApiResponse<HitlFeedbackSummaryResponse>>(`${this.apiUrl}/summary`);
  }

  recordFeedback(request: CreateHitlFeedbackRequest): Observable<ApiResponse<HitlFeedbackResponse>> {
    return this.http.post<ApiResponse<HitlFeedbackResponse>>(this.apiUrl, request);
  }

  exportDataset(
    request: ExportHitlDatasetRequest = {}
  ): Observable<ApiResponse<HitlFeedbackExportResponse>> {
    return this.http.post<ApiResponse<HitlFeedbackExportResponse>>(`${this.apiUrl}/export`, request);
  }

  deleteFeedback(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/${id}`);
  }
}
