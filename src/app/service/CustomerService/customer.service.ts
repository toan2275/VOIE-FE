import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { UpsertCustomerRequest } from '../../dto/request/Customer/CustomerRequest';
import { ApiResponse } from '../../dto/response/ApiResponse';
import { CustomerResponse } from '../../dto/response/Customer/CustomerResponse';
import { PageResponse } from '../../dto/response/PageResponse';

@Injectable({
  providedIn: 'root'
})
export class CustomerService {
  private readonly apiUrl = `${BaseURL.API_URL}customers`;

  constructor(private http: HttpClient) {}

  getCustomers(keyword?: string, page = 0, size = 20): Observable<ApiResponse<PageResponse<CustomerResponse>>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (keyword) params = params.set('keyword', keyword);
    return this.http.get<ApiResponse<PageResponse<CustomerResponse>>>(this.apiUrl, { params });
  }

  lookupByPhone(phone: string): Observable<ApiResponse<CustomerResponse | null>> {
    const params = new HttpParams().set('phone', phone);
    return this.http.get<ApiResponse<CustomerResponse | null>>(`${this.apiUrl}/lookup`, { params });
  }

  upsertCustomer(request: UpsertCustomerRequest): Observable<ApiResponse<CustomerResponse>> {
    return this.http.post<ApiResponse<CustomerResponse>>(this.apiUrl, request);
  }
}
