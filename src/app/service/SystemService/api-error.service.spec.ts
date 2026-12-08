import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ApiErrorService } from './api-error.service';

describe('ApiErrorService', () => {
  let service: ApiErrorService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ApiErrorService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should prioritize field_errors when present', () => {
    const httpError = new HttpErrorResponse({
      status: 400,
      error: {
        error_code: 'VALIDATION_ERROR',
        message: 'Bad Request',
        field_errors: [
          { field: 'sku', message: 'SKU không được để trống' }
        ]
      }
    });

    const normalized = service.normalize(httpError);
    expect(normalized.status).toBe(400);
    expect(normalized.code).toBe('VALIDATION_ERROR');
    expect(normalized.message).toBe('SKU không được để trống');
    expect(normalized.fieldErrors.length).toBe(1);
  });

  it('should return retry message for 429 rate limit responses', () => {
    const httpError = new HttpErrorResponse({
      status: 429,
      error: {
        error_code: 'RATE_LIMITED',
        retry_after: 15
      }
    });

    const normalized = service.normalize(httpError);
    expect(normalized.status).toBe(429);
    expect(normalized.retryAfter).toBe(15);
    expect(normalized.message).toContain('15 giây');
  });

  it('should localize error body into Vietnamese HttpErrorResponse', () => {
    const httpError = new HttpErrorResponse({
      status: 403,
      url: 'http://localhost:8080/api/v1/catalog/products',
      error: {
        message: 'Access is denied'
      }
    });

    const localized = service.localize(httpError);
    expect(localized.status).toBe(403);
    expect(localized.error.message).toContain('Bạn không có quyền');
    expect(localized.error.success).toBeFalse();
  });
});
