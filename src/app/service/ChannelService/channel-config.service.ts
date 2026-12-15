import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { UpsertChannelConfigRequest } from '../../dto/request/Channel/ChannelConfigRequest';
import { ApiResponse } from '../../dto/response/ApiResponse';
import { ChannelConfigResponse, ChannelSyncResponse } from '../../dto/response/Channel/ChannelConfigResponse';

@Injectable({
  providedIn: 'root'
})
export class ChannelConfigService {
  private readonly apiUrl = `${BaseURL.API_URL}channels`;
  private readonly webhookUrl = `${BaseURL.API_URL}webhooks/facebook`;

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

  verifyChannel(id: string): Observable<ApiResponse<ChannelConfigResponse>> {
    return this.http.post<ApiResponse<ChannelConfigResponse>>(
      `${this.apiUrl}/${encodeURIComponent(id)}/verify`,
      {}
    );
  }

  syncChannel(id: string): Observable<ApiResponse<ChannelSyncResponse>> {
    return this.http.post<ApiResponse<ChannelSyncResponse>>(
      `${this.apiUrl}/${encodeURIComponent(id)}/sync`,
      {}
    );
  }

  deleteChannel(id: string): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/${encodeURIComponent(id)}`);
  }

  verifyWebhookChallenge(verifyToken: string, challenge = 'VOIE_HANDSHAKE_OK'): Observable<string> {
    const params = new HttpParams()
      .set('hub.mode', 'subscribe')
      .set('hub.verify_token', verifyToken)
      .set('hub.challenge', challenge);
    return this.http.get(this.webhookUrl, { params, responseType: 'text' });
  }
}
