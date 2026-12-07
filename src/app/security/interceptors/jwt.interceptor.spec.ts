import { HTTP_INTERCEPTORS, HttpClient } from '@angular/common/http';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../../service/AuthService/auth-service.service';
import { JwtInterceptor } from './jwt.interceptor';

describe('JwtInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authServiceSpy: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj<AuthService>('AuthService', ['getAccessToken']);
    authServiceSpy.getAccessToken.and.returnValue('mock-jwt-token');

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: HTTP_INTERCEPTORS, useClass: JwtInterceptor, multi: true }
      ]
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should attach Bearer token for protected API calls', () => {
    http.get('http://localhost:8080/api/v1/orders').subscribe();

    const req = httpMock.expectOne('http://localhost:8080/api/v1/orders');
    expect(req.request.headers.get('Authorization')).toBe('Bearer mock-jwt-token');
    req.flush({});
  });

  it('should not attach Bearer token to /auth/login or /auth/register', () => {
    http.post('http://localhost:8080/api/v1/auth/login', {}).subscribe();
    const loginReq = httpMock.expectOne('http://localhost:8080/api/v1/auth/login');
    expect(loginReq.request.headers.has('Authorization')).toBeFalse();
    loginReq.flush({});

    http.post('http://localhost:8080/api/v1/auth/register', {}).subscribe();
    const registerReq = httpMock.expectOne('http://localhost:8080/api/v1/auth/register');
    expect(registerReq.request.headers.has('Authorization')).toBeFalse();
    registerReq.flush({});
  });
});
