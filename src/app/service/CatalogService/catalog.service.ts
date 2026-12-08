import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { ApiResponse } from '../../dto/response/ApiResponse';
import { PageResponse } from '../../dto/response/PageResponse';
import {
  CatalogOverviewResponse,
  CategoryResponse,
  ProductResponse
} from '../../dto/response/Catalog/CatalogResponse';
import {
  UpsertColorRequest,
  UpsertProductRequest
} from '../../dto/request/Catalog/CatalogRequest';

@Injectable({
  providedIn: 'root'
})
export class CatalogService {
  private readonly apiUrl = `${BaseURL.API_URL}catalog`;

  constructor(private http: HttpClient) {}

  getOverview(): Observable<ApiResponse<CatalogOverviewResponse>> {
    return this.http.get<ApiResponse<CatalogOverviewResponse>>(this.apiUrl);
  }

  getCategories(): Observable<ApiResponse<CategoryResponse[]>> {
    return this.http.get<ApiResponse<CategoryResponse[]>>(`${this.apiUrl}/categories`);
  }

  searchProducts(
    categoryCode?: string,
    keyword?: string,
    page: number = 0,
    size: number = 20
  ): Observable<ApiResponse<PageResponse<ProductResponse>>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (categoryCode && categoryCode.trim()) {
      params = params.set('categoryCode', categoryCode.trim());
    }
    if (keyword && keyword.trim()) {
      params = params.set('keyword', keyword.trim());
    }

    return this.http.get<ApiResponse<PageResponse<ProductResponse>>>(`${this.apiUrl}/products`, { params });
  }

  getProductBySku(sku: string): Observable<ApiResponse<ProductResponse>> {
    return this.http.get<ApiResponse<ProductResponse>>(`${this.apiUrl}/products/${encodeURIComponent(sku)}`);
  }

  upsertProduct(request: UpsertProductRequest): Observable<ApiResponse<CatalogOverviewResponse>> {
    return this.http.post<ApiResponse<CatalogOverviewResponse>>(`${this.apiUrl}/products`, request);
  }

  updateProductBySku(sku: string, request: UpsertProductRequest): Observable<ApiResponse<CatalogOverviewResponse>> {
    return this.http.put<ApiResponse<CatalogOverviewResponse>>(
      `${this.apiUrl}/products/${encodeURIComponent(sku)}`,
      request
    );
  }

  upsertColor(request: UpsertColorRequest): Observable<ApiResponse<CatalogOverviewResponse>> {
    return this.http.post<ApiResponse<CatalogOverviewResponse>>(`${this.apiUrl}/colors`, request);
  }
}
