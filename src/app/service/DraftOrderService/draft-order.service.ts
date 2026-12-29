import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { ApiResponse } from '../../dto/response/ApiResponse';
import { PageResponse } from '../../dto/response/PageResponse';
import {
  CreateDraftOrderRequest,
  ReviewOrderRequest
} from '../../dto/request/Order/DraftOrderRequest';
import { DraftOrderResponse } from '../../dto/response/Order/DraftOrderResponse';
import { OrderStatus } from '../../helper/enums/OrderStatus';

@Injectable({
  providedIn: 'root'
})
export class DraftOrderService {
  private readonly apiUrl = `${BaseURL.API_URL}orders`;

  constructor(private http: HttpClient) {}

  createDraftOrder(request: CreateDraftOrderRequest): Observable<ApiResponse<DraftOrderResponse>> {
    return this.http.post<ApiResponse<DraftOrderResponse>>(this.apiUrl, request);
  }

  getOrders(
    status?: OrderStatus | '',
    page: number = 0,
    size: number = 20
  ): Observable<ApiResponse<PageResponse<DraftOrderResponse>>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (status) {
      params = params.set('status', status);
    }

    return this.http.get<ApiResponse<PageResponse<DraftOrderResponse>>>(this.apiUrl, { params });
  }

  getOrderById(id: string): Observable<ApiResponse<DraftOrderResponse>> {
    return this.http.get<ApiResponse<DraftOrderResponse>>(`${this.apiUrl}/${encodeURIComponent(id)}`);
  }

  updateDraftOrder(id: string, request: CreateDraftOrderRequest): Observable<ApiResponse<DraftOrderResponse>> {
    return this.http.put<ApiResponse<DraftOrderResponse>>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      request
    );
  }

  exchangeOrder(id: string, request: CreateDraftOrderRequest): Observable<ApiResponse<DraftOrderResponse>> {
    return this.http.post<ApiResponse<DraftOrderResponse>>(
      `${this.apiUrl}/${encodeURIComponent(id)}/exchange`,
      request
    );
  }

  reviewOrder(id: string, request: ReviewOrderRequest): Observable<ApiResponse<DraftOrderResponse>> {
    return this.http.patch<ApiResponse<DraftOrderResponse>>(
      `${this.apiUrl}/${encodeURIComponent(id)}/review`,
      request
    );
  }
}
