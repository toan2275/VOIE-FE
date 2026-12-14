import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { BaseURL } from '../../../environments/BaseURL';
import { LlmService } from './llm.service';

describe('LlmService', () => {
  let service: LlmService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(LlmService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should call GET /llm/status', () => {
    service.getStatus().subscribe();
    const req = httpMock.expectOne(`${BaseURL.API_URL}llm/status`);
    expect(req.request.method).toBe('GET');
    req.flush({
      success: true,
      message: 'OK',
      data: {
        gemini_configured: false,
        openai_configured: false,
        offline_fallback_available: true,
        active_default_provider: 'offline_fallback'
      }
    });
  });

  it('should call POST /llm/normalize with text and use_llm option', () => {
    service
      .normalize({
        text: 'cho e aophong2c den szL sdt 0912.345.678',
        use_llm: false
      })
      .subscribe();

    const req = httpMock.expectOne(`${BaseURL.API_URL}llm/normalize`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.use_llm).toBe(false);
    req.flush({ success: true, message: 'OK', data: {} });
  });

  it('should call POST /llm/assist-conversation for Pancake AI CSKH assistant', () => {
    service
      .assistConversation({
        customer_name: 'Nguyễn Văn A',
        turns: [{ id: 't1', sender: 'CUSTOMER', text: 'Shop có áo polo đen size L không?' }],
        use_llm: false
      })
      .subscribe();

    const req = httpMock.expectOne(`${BaseURL.API_URL}llm/assist-conversation`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.turns.length).toBe(1);
    req.flush({ success: true, message: 'OK', data: { can_auto_create_order: false } });
  });
});
