import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { ApiResponse } from '../../dto/response/ApiResponse';
import { ReportSummaryResponse } from '../../dto/response/Report/ReportResponse';

@Injectable({
  providedIn: 'root'
})
export class ReportService {
  private readonly apiUrl = `${BaseURL.API_URL}reports`;

  constructor(private http: HttpClient) {}

  getSummary(): Observable<ApiResponse<ReportSummaryResponse>> {
    return this.http.get<ApiResponse<ReportSummaryResponse>>(`${this.apiUrl}/summary`);
  }
}
