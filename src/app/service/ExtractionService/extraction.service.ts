import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { ApiResponse } from '../../dto/response/ApiResponse';
import {
  CompareRequest,
  ExtractRequest,
  ExtractTurnsRequest
} from '../../dto/request/Extraction/ExtractionRequest';
import {
  CompareResponse,
  ExtractResponse,
  MultiTurnExtractResponse
} from '../../dto/response/Extraction/ExtractionResponse';

@Injectable({
  providedIn: 'root'
})
export class ExtractionService {
  private readonly apiUrl = BaseURL.API_URL;

  constructor(private http: HttpClient) {}

  extractSingle(request: ExtractRequest): Observable<ApiResponse<ExtractResponse>> {
    return this.http.post<ApiResponse<ExtractResponse>>(`${this.apiUrl}extract`, request);
  }

  extractTurns(request: ExtractTurnsRequest): Observable<ApiResponse<MultiTurnExtractResponse>> {
    return this.http.post<ApiResponse<MultiTurnExtractResponse>>(`${this.apiUrl}extract-turns`, request);
  }

  compareModels(request: CompareRequest): Observable<ApiResponse<CompareResponse>> {
    return this.http.post<ApiResponse<CompareResponse>>(`${this.apiUrl}compare`, request);
  }
}
