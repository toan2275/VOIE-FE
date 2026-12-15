import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { BaseURL } from '../../../environments/BaseURL';
import { ConversationInboxService } from './conversation-inbox.service';

describe('ConversationInboxService', () => {
  let service: ConversationInboxService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(ConversationInboxService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should call GET /conversations-inbox with status and keyword', () => {
    service.getConversations('OPEN', 0, 20, 'Nguyễn').subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${BaseURL.API_URL}conversations-inbox` &&
        r.params.get('status') === 'OPEN' &&
        r.params.get('keyword') === 'Nguyễn'
    );
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, message: 'OK', data: { content: [] } });
  });

  it('should pass activeOnly=true when filtering active Pancake queue', () => {
    service.getConversations('', 0, 40, undefined, true).subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${BaseURL.API_URL}conversations-inbox` &&
        !r.params.has('status') &&
        r.params.get('activeOnly') === 'true'
    );
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, message: 'OK', data: { content: [] } });
  });

  it('should call POST /conversations-inbox to create conversation thread', () => {
    service
      .createConversation({
        channel: 'PANCAKE',
        customer_name: 'Hoàng Minh Anh',
        initial_message: 'Shop có áo polo đen size L không?'
      })
      .subscribe();

    const req = httpMock.expectOne(`${BaseURL.API_URL}conversations-inbox`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.customer_name).toBe('Hoàng Minh Anh');
    req.flush({ success: true, message: 'Created', data: { id: 'c1' } });
  });

  it('should call POST /conversations-inbox/:id/ai-assist', () => {
    service
      .runAiAssist('conv-01', {
        selected_message_ids: ['m1', 'm2'],
        use_llm: false
      })
      .subscribe();

    const req = httpMock.expectOne(`${BaseURL.API_URL}conversations-inbox/conv-01/ai-assist`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.selected_message_ids).toEqual(['m1', 'm2']);
    req.flush({ success: true, message: 'OK', data: {} });
  });
});
