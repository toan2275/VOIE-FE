import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { ApiResponse } from '../../dto/response/ApiResponse';
import { HealthResponse } from '../../dto/response/Health/HealthResponse';

@Injectable({
  providedIn: 'root'
})
export class HealthService {
  private readonly apiUrl = `${BaseURL.API_URL}health`;

  constructor(private http: HttpClient) {}

  getHealth(): Observable<ApiResponse<HealthResponse>> {
    return this.http.get<ApiResponse<HealthResponse>>(this.apiUrl);
  }
}
