import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { BaseURL } from '../../../environments/BaseURL';
import { AuthService } from './auth-service.service';
import { AuthStorageService } from './AuthStorage/auth-storage.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let storage: AuthStorageService;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    storage = TestBed.inject(AuthStorageService);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('should login, store tokens, and load my-permissions from VOIE-BE', () => {
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = btoa(
      JSON.stringify({ sub: 'admin', roles: ['ADMIN'], exp: Math.floor(Date.now() / 1000) + 3600 })
    );
    const fakeJwt = `${header}.${payload}.sig`;

    let returnedAccessToken = '';
    service.login({ username: 'admin', password: 'Admin@123' }).subscribe((tokens) => {
      returnedAccessToken = tokens.accessToken;
    });

    const loginReq = httpMock.expectOne(`${BaseURL.API_URL}auth/login`);
    expect(loginReq.request.method).toBe('POST');
    expect(loginReq.request.body).toEqual({ username: 'admin', password: 'Admin@123' });

    const expEpoch = Math.floor(Date.now() / 1000) + 3600;
    loginReq.flush({
      success: true,
      message: 'Login successful',
      data: {
        access_token: fakeJwt,
        refresh_token: 'refresh-123',
        expire_access_token: expEpoch * 1000,
        expire_refresh_token: (expEpoch + 86400) * 1000,
        username: 'admin',
        roles: ['ADMIN']
      }
    });

    const permReq = httpMock.expectOne(`${BaseURL.API_URL}auth/my-permissions`);
    expect(permReq.request.method).toBe('GET');
    permReq.flush({
      success: true,
      message: 'OK',
      data: {
        roles: ['ADMIN'],
        permissions: ['PERM_ORDER_READ', 'PERM_ORDER_EXTRACT']
      }
    });

    expect(returnedAccessToken).toBe(fakeJwt);
    expect(storage.getTokens()?.refreshToken).toBe('refresh-123');
    expect(service.getPermissions()).toEqual(['PERM_ORDER_READ', 'PERM_ORDER_EXTRACT']);

    service.logout();
    const logoutReq = httpMock.expectOne(`${BaseURL.API_URL}auth/logout`);
    expect(logoutReq.request.method).toBe('POST');
    expect(logoutReq.request.headers.get('Authorization')).toBe(`Bearer ${fakeJwt}`);
    logoutReq.flush({ success: true, message: 'OK', data: 'Logged out' });
    expect(service.getAccessToken()).toBeNull();
  });

  it('should post change-password with snake_case body', () => {
    service.changePassword({ old_password: 'Old@123', new_password: 'New@123' }).subscribe();

    const req = httpMock.expectOne(`${BaseURL.API_URL}auth/change-password`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ old_password: 'Old@123', new_password: 'New@123' });
    req.flush({ success: true, message: 'OK', data: 'Changed' });
  });
});
