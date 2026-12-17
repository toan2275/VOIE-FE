import { HttpClient, HttpParams } from '@angular/common/http';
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

  getSummary(days?: number | null): Observable<ApiResponse<ReportSummaryResponse>> {
    let params = new HttpParams();
    if (days && days > 0) {
      params = params.set('days', days.toString());
    }
    return this.http.get<ApiResponse<ReportSummaryResponse>>(`${this.apiUrl}/summary`, { params });
  }
}
