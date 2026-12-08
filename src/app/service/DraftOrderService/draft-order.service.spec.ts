import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { BaseURL } from '../../../environments/BaseURL';
import { DraftOrderService } from './draft-order.service';

describe('DraftOrderService', () => {
  let service: DraftOrderService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(DraftOrderService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should call POST /orders keeping null quantity when QTY is missing', () => {
    service
      .createDraftOrder({
        raw_message: 'Lấy áo thun trắng size M về 12 Nguyễn Trãi',
        shipping_address: '12 Nguyễn Trãi',
        extraction_engine: 'M3_hybrid_ner_norm',
        items: [
          {
            sku: 'AT-01',
            raw_product_text: 'áo thun',
            quantity: null,
            color: 'WHITE',
            size: 'M',
            sku_status: 'FOUND'
          }
        ]
      })
      .subscribe();

    const req = httpMock.expectOne(`${BaseURL.API_URL}orders`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.items[0].quantity).toBeNull();
    expect(req.request.body.shipping_address).toBe('12 Nguyễn Trãi');
    req.flush({ success: true, message: 'Created', data: {} });
  });

  it('should call GET /orders with status, page, and size params', () => {
    service.getOrders('PENDING_REVIEW', 0, 10).subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${BaseURL.API_URL}orders` &&
        r.params.get('status') === 'PENDING_REVIEW' &&
        r.params.get('page') === '0' &&
        r.params.get('size') === '10'
    );
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, message: 'OK', data: { content: [] } });
  });

  it('should call PATCH /orders/:id/review for HITL approval', () => {
    service
      .reviewOrder('ord-123', {
        status: 'CONFIRMED',
        note: 'Đã gọi xác nhận với khách'
      })
      .subscribe();

    const req = httpMock.expectOne(`${BaseURL.API_URL}orders/ord-123/review`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({
      status: 'CONFIRMED',
      note: 'Đã gọi xác nhận với khách'
    });
    req.flush({ success: true, message: 'Reviewed', data: {} });
  });
});
