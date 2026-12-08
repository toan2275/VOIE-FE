import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { ApiResponse } from '../../dto/response/ApiResponse';
import { AuditLogResponse } from '../../dto/response/Audit/AuditLogResponse';
import { PageResponse } from '../../dto/response/PageResponse';

@Injectable({
  providedIn: 'root'
})
export class AuditLogService {
  private readonly apiUrl = `${BaseURL.API_URL}audit-logs`;

  constructor(private http: HttpClient) {}

  getAuditLogs(moduleName?: string, page = 0, size = 20): Observable<ApiResponse<PageResponse<AuditLogResponse>>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (moduleName) params = params.set('moduleName', moduleName);
    return this.http.get<ApiResponse<PageResponse<AuditLogResponse>>>(this.apiUrl, { params });
  }
}
