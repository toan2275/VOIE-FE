import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { BaseURL } from '../../../environments/BaseURL';
import { ExtractionService } from './extraction.service';

describe('ExtractionService', () => {
  let service: ExtractionService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(ExtractionService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should call POST /extract with text and method', () => {
    service
      .extractSingle({
        text: 'Cho 1 áo thun trắng size M về 0912345678',
        method: 'M3_hybrid_ner_norm',
        use_llm: false
      })
      .subscribe();

    const req = httpMock.expectOne(`${BaseURL.API_URL}extract`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.method).toBe('M3_hybrid_ner_norm');
    req.flush({ success: true, message: 'OK', data: {} });
  });

  it('should call POST /extract-turns for multi-turn extraction', () => {
    service
      .extractTurns({
        turns: [
          { id: 't1', text: 'Lấy 2 áo polo đen size L' },
          { id: 't2', text: 'Đổi sang màu trắng nhé, sđt 0909123456' }
        ],
        method: 'M3_hybrid_ner_norm',
        use_llm: false
      })
      .subscribe();

    const req = httpMock.expectOne(`${BaseURL.API_URL}extract-turns`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.turns.length).toBe(2);
    req.flush({ success: true, message: 'OK', data: {} });
  });

  it('should call POST /compare with text and use_llm flag', () => {
    service.compareModels({ text: 'Ship 1 quần jean size 32', use_llm: false }).subscribe();

    const req = httpMock.expectOne(`${BaseURL.API_URL}compare`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.text).toBe('Ship 1 quần jean size 32');
    expect(req.request.body.use_llm).toBeFalse();
    req.flush({ success: true, message: 'OK', data: {} });
  });
});
