import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { CreateHitlFeedbackRequest } from '../../dto/request/Hitl/HitlFeedbackRequest';
import { ApiResponse } from '../../dto/response/ApiResponse';
import { HitlFeedbackResponse } from '../../dto/response/Hitl/HitlFeedbackResponse';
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
    size = 20
  ): Observable<ApiResponse<PageResponse<HitlFeedbackResponse>>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (exportedOnly !== undefined) params = params.set('exportedOnly', String(exportedOnly));
    return this.http.get<ApiResponse<PageResponse<HitlFeedbackResponse>>>(this.apiUrl, { params });
  }

  recordFeedback(request: CreateHitlFeedbackRequest): Observable<ApiResponse<HitlFeedbackResponse>> {
    return this.http.post<ApiResponse<HitlFeedbackResponse>>(this.apiUrl, request);
  }
}
