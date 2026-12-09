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
    size: number = 20,
    active?: boolean | null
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
    if (active !== null && active !== undefined) {
      params = params.set('active', String(active));
    }

    return this.http.get<ApiResponse<PageResponse<ProductResponse>>>(`${this.apiUrl}/products`, { params });
  }

  getProductBySku(sku: string): Observable<ApiResponse<ProductResponse>> {
    return this.http.get<ApiResponse<ProductResponse>>(`${this.apiUrl}/products/${encodeURIComponent(sku)}`);
  }

  getNextProductSku(categoryCode: string): Observable<ApiResponse<string>> {
    const params = new HttpParams().set('categoryCode', categoryCode);
    return this.http.get<ApiResponse<string>>(`${this.apiUrl}/products/next-sku`, { params });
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

  deleteProductBySku(sku: string): Observable<ApiResponse<CatalogOverviewResponse>> {
    return this.http.delete<ApiResponse<CatalogOverviewResponse>>(
      `${this.apiUrl}/products/${encodeURIComponent(sku)}`
    );
  }

  updateProductStatus(sku: string, active: boolean): Observable<ApiResponse<CatalogOverviewResponse>> {
    const params = new HttpParams().set('active', String(active));
    return this.http.patch<ApiResponse<CatalogOverviewResponse>>(
      `${this.apiUrl}/products/${encodeURIComponent(sku)}/status`,
      {},
      { params }
    );
  }

  deleteColorByCode(code: string): Observable<ApiResponse<CatalogOverviewResponse>> {
    return this.http.delete<ApiResponse<CatalogOverviewResponse>>(
      `${this.apiUrl}/colors/${encodeURIComponent(code)}`
    );
  }
}
