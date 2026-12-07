import { HTTP_INTERCEPTORS, HttpClient, HttpErrorResponse } from '@angular/common/http';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from '../../service/AuthService/auth-service.service';
import { ApiErrorService } from '../../service/SystemService/api-error.service';
import { ToastrService } from '../../service/SystemService/toastr.service';
import { ErrorInterceptor } from './error.interceptor';

describe('ErrorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authServiceSpy: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj<AuthService>('AuthService', [
      'getTokens',
      'refreshToken',
      'setSession',
      'logout',
      'isAuthenticated',
      'getSessionVersion',
      'isCurrentSession'
    ]);
    authServiceSpy.isAuthenticated.and.returnValue(false);

    const toastrSpy = jasmine.createSpyObj<ToastrService>('ToastrService', ['warning', 'error', 'success', 'info']);
    const routerSpy = jasmine.createSpyObj<Router>('Router', ['navigate']);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        ApiErrorService,
        { provide: AuthService, useValue: authServiceSpy },
        { provide: ToastrService, useValue: toastrSpy },
        { provide: Router, useValue: routerSpy },
        { provide: HTTP_INTERCEPTORS, useClass: ErrorInterceptor, multi: true }
      ]
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should not trigger token refresh or expireSession when /auth/logout returns 401', () => {
    let caughtStatus = 0;
    http.post('http://localhost:8080/api/v1/auth/logout', {}).subscribe({
      error: (err: HttpErrorResponse) => {
        caughtStatus = err.status;
      }
    });

    const req = httpMock.expectOne('http://localhost:8080/api/v1/auth/logout');
    req.flush({ success: false, message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(caughtStatus).toBe(401);
    expect(authServiceSpy.refreshToken).not.toHaveBeenCalled();
    expect(authServiceSpy.logout).not.toHaveBeenCalled();
  });
});
