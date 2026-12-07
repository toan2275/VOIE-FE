import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {
  BehaviorSubject,
  catchError,
  finalize,
  map,
  Observable,
  of,
  shareReplay,
  tap,
  throwError
} from 'rxjs';
import { BaseURL } from '../../../environments/BaseURL';
import { LoginRequest } from '../../dto/request/Auth/LoginRequest';
import { RegisterRequest } from '../../dto/request/Auth/RegisterRequest';
import { RefreshTokenRequest } from '../../dto/request/Auth/RefreshTokenRequest';
import { ChangePasswordRequest } from '../../dto/request/Auth/ChangePasswordRequest';
import { CheckPermissionRequest } from '../../dto/request/Permission/PermissionRequest';
import { AuthResponse } from '../../dto/response/Auth/AuthResponse';
import { RefreshTokenResponse } from '../../dto/response/Auth/RefreshTokenResponse';
import { AuthMapper } from '../../helper/mapper/Authmapper';
import { AuthState } from '../../dto/response/Auth/AuthState';
import { AuthStorageService } from './AuthStorage/auth-storage.service';
import { AuthTokens } from '../../dto/response/Auth/AuthTokens';
import { ApiResponse } from '../../dto/response/ApiResponse';
import { CheckPermissionResponse, MyPermissionsResponse } from '../../dto/response/Permission/PermissionResponse';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = `${BaseURL.API_URL}auth`;

  private authStateSubject = new BehaviorSubject<AuthState>(this.mapper.getInitialState());
  authState$ = this.authStateSubject.asObservable();
  private permissionsRequest$: Observable<string[]> | null = null;
  private permissionsLoaded = false;
  private sessionVersion = 0;

  constructor(
    private http: HttpClient,
    private mapper: AuthMapper,
    private storage: AuthStorageService
  ) {
    this.restoreSession();
  }

  login(request: LoginRequest): Observable<AuthTokens> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.apiUrl}/login`, request).pipe(
      map(res => this.mapper.mapToTokens(res.data)),
      tap(tokens => this.setSession(tokens))
    );
  }

  register(request: RegisterRequest): Observable<ApiResponse<AuthResponse>> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.apiUrl}/register`, request);
  }

  refreshToken(request: RefreshTokenRequest): Observable<ApiResponse<RefreshTokenResponse>> {
    return this.http.post<ApiResponse<RefreshTokenResponse>>(`${this.apiUrl}/refresh-token`, request);
  }

  changePassword(request: ChangePasswordRequest): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(`${this.apiUrl}/change-password`, request);
  }

  setSession(tokens: AuthTokens): void {
    this.sessionVersion++;
    this.storage.saveTokens(tokens);
    this.permissionsLoaded = false;
    const newState = {
      ...this.mapper.mapToState(tokens),
      permissions: []
    };
    this.authStateSubject.next(newState);
    this.ensurePermissionsLoaded(true).subscribe({
      error: () => void 0
    });
  }

  private restoreSession(): void {
    const tokens = this.storage.getTokens();
    if (tokens) {
      this.sessionVersion++;
      this.permissionsLoaded = false;
      this.authStateSubject.next({
        ...this.mapper.mapToState(tokens),
        permissions: []
      });
    }
  }

  logout(): void {
    const accessToken = this.getAccessToken();
    this.sessionVersion++;
    this.storage.clear();
    this.permissionsLoaded = false;
    this.permissionsRequest$ = null;
    this.authStateSubject.next(this.mapper.getInitialState());

    if (accessToken) {
      this.http
        .post<ApiResponse<string>>(
          `${this.apiUrl}/logout`,
          {},
          { headers: { Authorization: `Bearer ${accessToken}` } }
        )
        .pipe(catchError(() => of(null)))
        .subscribe();
    }
  }

  getAccessToken(): string | null {
    return this.authStateSubject.value.tokens?.accessToken ?? null;
  }

  getTokens(): AuthTokens | null {
    return this.authStateSubject.value.tokens;
  }

  getSessionVersion(): number {
    return this.sessionVersion;
  }

  isCurrentSession(version: number): boolean {
    return this.sessionVersion === version;
  }

  isAuthenticated(): boolean {
    return this.authStateSubject.value.isAuthenticated;
  }

  isLoggedIn(): boolean {
    return this.authStateSubject.value.isAuthenticated;
  }

  getRoles(): string[] {
    return this.authStateSubject.value.roles;
  }

  getPermissions(): string[] {
    return this.authStateSubject.value.permissions;
  }

  hasPermission(permissionCode: string): boolean {
    return this.getPermissions().includes(permissionCode);
  }

  hasAnyPermission(permissionCodes: string[]): boolean {
    return permissionCodes.some((permissionCode) => this.hasPermission(permissionCode));
  }

  checkPermission(request: CheckPermissionRequest): Observable<ApiResponse<CheckPermissionResponse>> {
    return this.http.post<ApiResponse<CheckPermissionResponse>>(`${this.apiUrl}/check-permission`, request);
  }

  getMyPermissions(): Observable<ApiResponse<MyPermissionsResponse>> {
    return this.http.get<ApiResponse<MyPermissionsResponse>>(`${this.apiUrl}/my-permissions`);
  }

  ensurePermissionsLoaded(force = false): Observable<string[]> {
    if (!this.isAuthenticated()) {
      this.permissionsLoaded = false;
      this.permissionsRequest$ = null;
      this.updatePermissions([]);
      return of([]);
    }

    if (!force && this.permissionsLoaded) {
      return of(this.getPermissions());
    }

    if (!force && this.permissionsRequest$) {
      return this.permissionsRequest$;
    }

    const requestSessionVersion = this.sessionVersion;
    const request$ = this.getMyPermissions().pipe(
      map((res) => res.success ? (res.data?.permissions ?? []) : []),
      tap((permissions) => {
        if (this.isCurrentSession(requestSessionVersion)) {
          this.permissionsLoaded = true;
          this.updatePermissions(permissions);
        }
      }),
      catchError((error) => {
        if (this.isCurrentSession(requestSessionVersion)) {
          this.permissionsLoaded = false;
        }
        return throwError(() => error);
      }),
      finalize(() => {
        this.permissionsRequest$ = null;
      }),
      shareReplay(1)
    );

    this.permissionsRequest$ = request$;
    return request$;
  }

  private updatePermissions(permissions: string[]): void {
    const currentState = this.authStateSubject.value;
    this.authStateSubject.next({
      ...currentState,
      permissions
    });
  }
}
