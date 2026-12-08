import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { UpsertChannelConfigRequest } from '../../dto/request/Channel/ChannelConfigRequest';
import { ApiResponse } from '../../dto/response/ApiResponse';
import { ChannelConfigResponse } from '../../dto/response/Channel/ChannelConfigResponse';

@Injectable({
  providedIn: 'root'
})
export class ChannelConfigService {
  private readonly apiUrl = `${BaseURL.API_URL}channels`;

  constructor(private http: HttpClient) {}

  getAllChannels(): Observable<ApiResponse<ChannelConfigResponse[]>> {
    return this.http.get<ApiResponse<ChannelConfigResponse[]>>(this.apiUrl);
  }

  upsertChannel(request: UpsertChannelConfigRequest): Observable<ApiResponse<ChannelConfigResponse>> {
    return this.http.post<ApiResponse<ChannelConfigResponse>>(this.apiUrl, request);
  }

  toggleWebhook(id: string, enabled: boolean): Observable<ApiResponse<ChannelConfigResponse>> {
    const params = new HttpParams().set('enabled', String(enabled));
    return this.http.patch<ApiResponse<ChannelConfigResponse>>(
      `${this.apiUrl}/${encodeURIComponent(id)}/webhook`,
      null,
      { params }
    );
  }
}
