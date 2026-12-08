import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { UpsertRoleRequest } from '../../dto/request/User/UserManagementRequest';
import { ApiResponse } from '../../dto/response/ApiResponse';
import { PermissionItemResponse, RoleItemResponse } from '../../dto/response/User/UserManagementResponse';

@Injectable({
  providedIn: 'root'
})
export class RbacService {
  private readonly apiUrl = `${BaseURL.API_URL}rbac`;

  constructor(private http: HttpClient) {}

  getRoles(): Observable<ApiResponse<RoleItemResponse[]>> {
    return this.http.get<ApiResponse<RoleItemResponse[]>>(`${this.apiUrl}/roles`);
  }

  getPermissions(): Observable<ApiResponse<PermissionItemResponse[]>> {
    return this.http.get<ApiResponse<PermissionItemResponse[]>>(`${this.apiUrl}/permissions`);
  }

  upsertRole(request: UpsertRoleRequest): Observable<ApiResponse<RoleItemResponse>> {
    return this.http.post<ApiResponse<RoleItemResponse>>(`${this.apiUrl}/roles`, request);
  }
}
