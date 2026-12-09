import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { UpsertVariantRequest } from '../../dto/request/Catalog/VariantRequest';
import { ApiResponse } from '../../dto/response/ApiResponse';
import { ProductVariantResponse } from '../../dto/response/Catalog/VariantResponse';

@Injectable({
  providedIn: 'root'
})
export class CatalogVariantService {
  private readonly apiUrl = `${BaseURL.API_URL}catalog/variants`;

  constructor(private http: HttpClient) {}

  getVariantsBySku(sku: string): Observable<ApiResponse<ProductVariantResponse[]>> {
    return this.http.get<ApiResponse<ProductVariantResponse[]>>(`${this.apiUrl}/${encodeURIComponent(sku)}`);
  }

  upsertVariant(request: UpsertVariantRequest): Observable<ApiResponse<ProductVariantResponse>> {
    return this.http.post<ApiResponse<ProductVariantResponse>>(this.apiUrl, request);
  }

  deleteVariant(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/${encodeURIComponent(id)}`);
  }
}
