import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { AssignRolesRequest, UpdateUserProfileRequest } from '../../dto/request/User/UserManagementRequest';
import { ApiResponse } from '../../dto/response/ApiResponse';
import { PageResponse } from '../../dto/response/PageResponse';
import { UserAccountResponse } from '../../dto/response/User/UserManagementResponse';

@Injectable({
  providedIn: 'root'
})
export class UserManagementService {
  private readonly apiUrl = `${BaseURL.API_URL}users`;

  constructor(private http: HttpClient) {}

  getMyProfile(): Observable<ApiResponse<UserAccountResponse>> {
    return this.http.get<ApiResponse<UserAccountResponse>>(`${this.apiUrl}/me`);
  }

  updateMyProfile(request: UpdateUserProfileRequest): Observable<ApiResponse<UserAccountResponse>> {
    return this.http.put<ApiResponse<UserAccountResponse>>(`${this.apiUrl}/me`, request);
  }

  getUsers(page = 0, size = 20): Observable<ApiResponse<PageResponse<UserAccountResponse>>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<ApiResponse<PageResponse<UserAccountResponse>>>(this.apiUrl, { params });
  }

  updateUserStatus(userId: string, status: 'ACTIVE' | 'INACTIVE' | 'LOCKED'): Observable<ApiResponse<UserAccountResponse>> {
    const params = new HttpParams().set('status', status);
    return this.http.patch<ApiResponse<UserAccountResponse>>(
      `${this.apiUrl}/${encodeURIComponent(userId)}/status`,
      null,
      { params }
    );
  }

  assignRoles(userId: string, request: AssignRolesRequest): Observable<ApiResponse<UserAccountResponse>> {
    return this.http.put<ApiResponse<UserAccountResponse>>(
      `${this.apiUrl}/${encodeURIComponent(userId)}/roles`,
      request
    );
  }
}
